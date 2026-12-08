import Foundation
import Security
let args=CommandLine.arguments
if args.count != 3 { fputs("Usage: EngageKeychain set|get|delete account\n",stderr);exit(2) }
let account=args[2]
var query:[String:Any]=[kSecClass as String:kSecClassGenericPassword,kSecAttrService as String:"us.mcpengage.remote",kSecAttrAccount as String:account]
var status:OSStatus
switch args[1] {
case "set":
 let value=FileHandle.standardInput.readDataToEndOfFile();if value.isEmpty||value.count>16384{exit(2)}
 status=SecItemUpdate(query as CFDictionary,[kSecValueData as String:value] as CFDictionary)
 if status==errSecItemNotFound { query[kSecValueData as String]=value;query[kSecAttrAccessible as String]=kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly;status=SecItemAdd(query as CFDictionary,nil) }
case "get":
 query[kSecReturnData as String]=true;query[kSecMatchLimit as String]=kSecMatchLimitOne
 var item:CFTypeRef?;status=SecItemCopyMatching(query as CFDictionary,&item);if status==errSecSuccess,let data=item as? Data{FileHandle.standardOutput.write(data)}
case "delete":status=SecItemDelete(query as CFDictionary)
default:exit(2)
}
if status != errSecSuccess { fputs("Keychain operation failed: \(status)\n",stderr);exit(1) }
