const {
  withAndroidManifest,
  withDangerousMod,
  withMainApplication,
  AndroidConfig,
} = require('@expo/config-plugins');
const fs = require('fs');
const path = require('path');

const PACKAGE = 'com.anticall.app';

const CALL_SCREENING_SERVICE = `package ${PACKAGE}

import android.net.Uri
import android.telecom.Call
import android.telecom.CallScreeningService
import android.telecom.CallScreeningService.CallResponse
import android.util.Log
import java.util.HashSet

class AnticallScreeningService : CallScreeningService() {
    override fun onScreenCall(callDetails: Call.Details) {
        if (callDetails.callDirection != Call.Details.DIRECTION_INCOMING) {
            respondToCall(callDetails, CallResponse.Builder().build())
            return
        }
        val handle = callDetails.handle ?: run {
            respondToCall(callDetails, CallResponse.Builder().build())
            return
        }
        val number = normalizeNumber(handle.schemeSpecificPart ?: "")
        val blocklist = getBlocklist()
        val allowlist = getAllowlist()
        val blockRegional = getBlockRegional()
        val homeRegion = getHomeRegion()
        if (number in allowlist) {
            respondToCall(callDetails, CallResponse.Builder().build())
            return
        }
        val blockAll = getBlockAll()
        val isInBlocklist = number in blocklist
        val isOutsideRegion = blockRegional && !numberMatchesRegion(number, homeRegion)
        val shouldBlock = blockAll || isInBlocklist || isOutsideRegion
        val response = CallResponse.Builder()
            .setDisallowCall(shouldBlock)
            .setRejectCall(shouldBlock)
            .setSilenceCall(shouldBlock)
            .setSkipCallLog(shouldBlock)
            .setSkipNotification(shouldBlock)
            .build()
        respondToCall(callDetails, response)
    }

    private fun getBlocklist(): Set<String> {
        return try {
            val prefs = getSharedPreferences(BLOCKLIST_PREFS, MODE_PRIVATE)
            prefs.getStringSet(BLOCKLIST_KEY, emptySet()) ?: emptySet()
        } catch (e: Exception) {
            Log.e("AnticallScreening", "Failed to read blocklist", e)
            emptySet()
        }
    }

    private fun getAllowlist(): Set<String> {
        return try {
            val prefs = getSharedPreferences(BLOCKLIST_PREFS, MODE_PRIVATE)
            prefs.getStringSet(ALLOWLIST_KEY, emptySet()) ?: emptySet()
        } catch (e: Exception) {
            Log.e("AnticallScreening", "Failed to read allowlist", e)
            emptySet()
        }
    }

    private fun getBlockAll(): Boolean {
        return try {
            val prefs = getSharedPreferences(BLOCKLIST_PREFS, MODE_PRIVATE)
            prefs.getBoolean(BLOCK_ALL_KEY, false)
        } catch (e: Exception) {
            false
        }
    }

    private fun getBlockRegional(): Boolean {
        return try {
            val prefs = getSharedPreferences(BLOCKLIST_PREFS, MODE_PRIVATE)
            prefs.getBoolean(REGIONAL_KEY, false)
        } catch (e: Exception) {
            false
        }
    }

    private fun getHomeRegion(): String {
        return try {
            val prefs = getSharedPreferences(BLOCKLIST_PREFS, MODE_PRIVATE)
            prefs.getString(REGION_KEY, "+1") ?: "+1"
        } catch (e: Exception) {
            "+1"
        }
    }

    private fun numberMatchesRegion(number: String, homeRegion: String): Boolean {
        val digits = number.replace(Regex("[^0-9]"), "")
        val regionDigits = homeRegion.replace(Regex("[^0-9]"), "")
        if (regionDigits.isEmpty()) return true
        return when {
            regionDigits == "1" -> digits.length == 10 || (digits.length == 11 && digits.startsWith("1"))
            else -> digits.startsWith(regionDigits)
        }
    }

    private fun normalizeNumber(num: String): String {
        val digits = num.replace(Regex("[^0-9]"), "")
        return when {
            digits.length < 10 -> digits
            digits.length == 10 -> "+1\$digits"
            digits.length == 11 && digits.startsWith("1") -> "+1\${digits.drop(1)}"
            else -> "+\$digits"
        }
    }

    companion object {
        const val BLOCKLIST_PREFS = "anticall_blocklist"
        const val BLOCKLIST_KEY = "numbers"
        const val ALLOWLIST_KEY = "allowlist"
        const val BLOCK_ALL_KEY = "block_all"
        const val REGIONAL_KEY = "block_regional"
        const val REGION_KEY = "home_region"
    }
}
`;

const BLOCKLIST_MODULE = `package ${PACKAGE}

import android.app.Activity
import android.app.role.RoleManager
import android.content.Context
import android.database.Cursor
import android.os.Build
import android.provider.CallLog
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableArray
import com.facebook.react.bridge.UiThreadUtil

class BlocklistModule(reactContext: ReactApplicationContext) : ReactContextBaseJavaModule(reactContext) {
    override fun getName() = "BlocklistModule"

    @ReactMethod
    fun requestCallScreeningRole(promise: com.facebook.react.bridge.Promise) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
            promise.resolve(false)
            return
        }
        val activity = reactApplicationContext.currentActivity ?: run {
            promise.resolve(false)
            return
        }
        val roleManager = activity.getSystemService(Activity.ROLE_SERVICE) as? RoleManager ?: run {
            promise.resolve(false)
            return
        }
        if (!roleManager.isRoleAvailable(RoleManager.ROLE_CALL_SCREENING)) {
            promise.resolve(false)
            return
        }
        val intent = roleManager.createRequestRoleIntent(RoleManager.ROLE_CALL_SCREENING)
        UiThreadUtil.runOnUiThread {
            try {
                activity.startActivityForResult(intent, 9001)
                promise.resolve(true)
            } catch (e: Exception) {
                promise.resolve(false)
            }
        }
    }

    @ReactMethod
    fun setBlocklist(numbers: ReadableArray) {
        val set = HashSet<String>()
        for (i in 0 until numbers.size()) {
            val num = numbers.getString(i) ?: continue
            set.add(normalizeNumber(num))
        }
        reactApplicationContext.getSharedPreferences(AnticallScreeningService.BLOCKLIST_PREFS, Context.MODE_PRIVATE)
            .edit()
            .putStringSet(AnticallScreeningService.BLOCKLIST_KEY, set)
            .apply()
    }

    @ReactMethod
    fun setAllowlist(numbers: ReadableArray) {
        val set = HashSet<String>()
        for (i in 0 until numbers.size()) {
            val num = numbers.getString(i) ?: continue
            set.add(normalizeNumber(num))
        }
        reactApplicationContext.getSharedPreferences(AnticallScreeningService.BLOCKLIST_PREFS, Context.MODE_PRIVATE)
            .edit()
            .putStringSet(AnticallScreeningService.ALLOWLIST_KEY, set)
            .apply()
    }

    @ReactMethod
    fun setBlockAll(enabled: Boolean) {
        reactApplicationContext.getSharedPreferences(AnticallScreeningService.BLOCKLIST_PREFS, Context.MODE_PRIVATE)
            .edit()
            .putBoolean(AnticallScreeningService.BLOCK_ALL_KEY, enabled)
            .apply()
    }

    @ReactMethod
    fun setBlockRegional(enabled: Boolean, homeRegion: String) {
        reactApplicationContext.getSharedPreferences(AnticallScreeningService.BLOCKLIST_PREFS, Context.MODE_PRIVATE)
            .edit()
            .putBoolean(AnticallScreeningService.REGIONAL_KEY, enabled)
            .putString(AnticallScreeningService.REGION_KEY, homeRegion.ifEmpty { "+1" })
            .apply()
    }

    @ReactMethod
    fun getCallLogs(limit: Int, promise: Promise) {
        try {
            val uri = CallLog.Calls.CONTENT_URI.buildUpon()
                .appendQueryParameter(CallLog.Calls.LIMIT_PARAM_KEY, limit.toString())
                .build()
            val projection = arrayOf(CallLog.Calls.NUMBER, CallLog.Calls.DATE, CallLog.Calls.TYPE)
            val sortOrder = "\${CallLog.Calls.DATE} DESC"
            val cursor: Cursor? = reactApplicationContext.contentResolver.query(uri, projection, null, null, sortOrder)
            val list = Arguments.createArray()
            cursor?.use { c ->
                val numIdx = c.getColumnIndex(CallLog.Calls.NUMBER)
                val dateIdx = c.getColumnIndex(CallLog.Calls.DATE)
                val typeIdx = c.getColumnIndex(CallLog.Calls.TYPE)
                var count = 0
                while (c.moveToNext() && count < limit) {
                    count++
                    val map = Arguments.createMap()
                    map.putString("number", c.getString(numIdx) ?: "")
                    map.putDouble("date", c.getLong(dateIdx).toDouble())
                    val typeInt = c.getInt(typeIdx)
                    map.putString("type", when (typeInt) {
                        CallLog.Calls.MISSED_TYPE -> "missed"
                        CallLog.Calls.OUTGOING_TYPE -> "outgoing"
                        else -> "incoming"
                    })
                    list.pushMap(map)
                }
            }
            promise.resolve(list)
        } catch (e: Exception) {
            promise.reject("GET_CALL_LOGS_ERROR", e.message, e)
        }
    }

    private fun normalizeNumber(num: String): String {
        val digits = num.replace(Regex("[^0-9]"), "")
        return when {
            digits.length < 10 -> digits
            digits.length == 10 -> "+1\$digits"
            digits.length == 11 && digits.startsWith("1") -> "+1\${digits.drop(1)}"
            else -> "+\$digits"
        }
    }
}
`;

const BLOCKLIST_PACKAGE = `package ${PACKAGE}

import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.uimanager.ViewManager

class BlocklistPackage : ReactPackage {
    override fun createNativeModules(reactContext: ReactApplicationContext): List<NativeModule> {
        return listOf(BlocklistModule(reactContext))
    }

    override fun createViewManagers(reactContext: ReactApplicationContext): List<ViewManager<*, *>> {
        return emptyList()
    }
}
`;

function withCallScreeningService(config) {
  config = withAndroidManifest(config, (config) => {
    const mainApplication = AndroidConfig.Manifest.getMainApplicationOrThrow(config.modResults);
    if (!mainApplication.service) {
      mainApplication.service = [];
    }
    mainApplication.service.push({
      $: {
        'android:name': '.AnticallScreeningService',
        'android:permission': 'android.permission.BIND_SCREENING_SERVICE',
        'android:exported': 'true',
      },
      'intent-filter': [
        {
          action: [{ $: { 'android:name': 'android.telecom.CallScreeningService' } }],
        },
      ],
    });
    return config;
  });

  config = withDangerousMod(config, [
    'android',
    async (config) => {
      const projectRoot = config.modRequest.platformProjectRoot;
      const javaDir = path.join(projectRoot, 'app/src/main/java/com/anticall/app');
      fs.mkdirSync(javaDir, { recursive: true });
      fs.writeFileSync(path.join(javaDir, 'AnticallScreeningService.kt'), CALL_SCREENING_SERVICE);
      fs.writeFileSync(path.join(javaDir, 'BlocklistModule.kt'), BLOCKLIST_MODULE);
      fs.writeFileSync(path.join(javaDir, 'BlocklistPackage.kt'), BLOCKLIST_PACKAGE);
      return config;
    },
  ]);

  config = withMainApplication(config, (config) => {
    let contents = config.modResults.contents;
    if (!contents.includes('BlocklistPackage')) {
      contents = contents.replace(
        '// add(MyReactNativePackage())',
        'add(BlocklistPackage())'
      );
    }
    config.modResults.contents = contents;
    return config;
  });

  return config;
}

module.exports = withCallScreeningService;
