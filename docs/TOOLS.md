# MCP tool inventory

Generated from 125 registered tools. Tool availability remains subject to local opt-ins, credential scopes and macOS permissions.

| Tool | Access | Purpose |
|---|---|---|
| device_info | read | Identify local host and enabled capabilities |
| files_list | read | List authorized workspace directory |
| files_read | read | Read UTF-8 file within authorized workspace |
| files_write | write | Atomically write UTF-8 file within workspace; previous contents retained in private trash |
| terminal_exec | write | Execute shell directly as the logged-in user; shell scope is unsandboxed. Timeout kills the process group and inherited service secrets are removed. |
| computer_screenshot | read | Capture a display, window or region as compressed JPEG; returns geometry and change hash |
| computer_click | write | Operate pointer in global display points |
| computer_move | write | Operate pointer in global display points |
| computer_type | write | Type literal Unicode text into the focused application |
| computer_key | write | Press a named key or physical macOS key code |
| computer_open_app | write | Launch application by bundle ID or installed app name |
| files_metadata | read | Inspect workspace file metadata |
| files_mkdir | write | Create workspace directory |
| files_copy | write | Copy workspace file without overwriting |
| files_move | write | Rename workspace file; destination must not exist |
| files_search | read | Efficient fixed-string text or filename search using ripgrep; no symlink following |
| system_disk | read | Report disk space |
| system_processes | read | List processes without command arguments |
| computer_displays | read | List active displays, bounds, scaling and available modes |
| computer_apps | read | List installed application names |
| computer_double_click | write | Operate pointer in global display points |
| computer_right_click | write | Operate pointer in global display points |
| computer_drag | write | Drag pointer between global display points |
| computer_cursor | read | Read cursor location in global points |
| clipboard_read | read | Read clipboard text |
| files_read_batch | read | Read up to ten workspace text files |
| files_edit | write | Replace exactly one matching span; save restorable backup and atomic write |
| files_binary | read | Read small binary file as base64 |
| process_start | write | Start user-level shell process; shell opt-in required |
| process_output | read | Read buffered process output |
| process_input | write | Send text to managed process |
| process_stop | write | Stop managed process group |
| process_list | read | List managed processes |
| process_forget | write | Remove completed session from memory |
| clipboard_write | write | Write clipboard text |
| computer_shortcut | write | Press a key with modifier keys |
| system_memory | read | Read memory statistics |
| system_uptime | read | Read uptime |
| computer_running_apps | read | List running native apps and process identifiers |
| computer_accessibility | read | Inspect structured Accessibility tree; element IDs expire after 120 seconds or next snapshot |
| macos_shortcuts_list | read | List installed Shortcuts |
| macos_shortcut_run | write | Run named local Shortcut; execution opt-in required |
| files_upload | write | Create a binary file from base64; never overwrites |
| files_image | read | Read a workspace PNG or JPEG image as MCP image content |
| files_chmod | write | Set owner/group/other permissions on a file; no setuid bits |
| files_trash | write | Move a workspace item into private recoverable trash; no permanent deletion |
| files_restore | write | Restore an item from private trash; destination must not exist |
| files_watch | write | Watch a workspace directory; bounded event queue, no file contents |
| files_watch_poll | read | Read file watch events after a sequence number |
| files_watch_stop | write | Stop a watch |
| files_batch | write | Execute up to 25 filesystem operations in order, stop on first failure; not transactional |
| files_download | write | Download an HTTPS file from a locally allowed hostname, at most 8 MiB; no redirects or private IPs |
| files_copy_tree | write | Recursively copy a directory without following symlinks or overwriting existing items |
| files_read_chunk | write | Read a bounded binary chunk and next byte offset for large files |
| files_upload_begin | write | Begin a new chunked upload, maximum 1 GiB, with final SHA-256 verification |
| files_upload_chunk | write | Append exactly the next binary chunk to a pending upload |
| files_upload_finish | write | Validate length and SHA-256, then commit upload without overwriting |
| files_upload_cancel | write | Remove an incomplete upload |
| computer_virtual_display | write | Optional BetterDisplay adapter for headless Macs. Requires operator-installed BetterDisplay; uses its documented CLI and never removes other displays. |
| pty_start | write | Start persistent interactive PTY. Shell scope grants unsandboxed user-level execution |
| pty_read | read | Read incremental PTY output by character offset; bounded long poll supports streaming clients |
| pty_input | write | Send literal bytes to a persistent PTY; include newline to execute |
| pty_resize | write | Resize a PTY |
| pty_stop | write | Terminate a managed PTY |
| pty_forget | write | Release completed PTY record |
| pty_list | read | List managed PTYs |
| process_terminate | write | Send TERM to an explicitly selected user-owned PID; verify process identity first |
| service_control | write | Inspect/start/restart/stop an explicitly allowlisted login service |
| system_awake | write | Prevent idle sleep for a bounded duration; does not disable screen locking |
| system_allow_sleep | write | Release a managed sleep assertion |
| system_sleep | write | Put this Mac to sleep. Remote access will disconnect; requires explicit confirmation |
| computer_test_window | write | Open the agent-owned disposable acceptance-test window |
| computer_test_state | read | Read only the disposable acceptance-test window state |
| permissions_status | read | Diagnose signed app permission, graphical login, display and disconnect state |
| permissions_request | write | Request legitimate native Screen Recording and Accessibility permissions |
| emergency_disconnect | write | Immediately disable all agent tool execution until locally reconnected |
| computer_input | write | Full native input including scrolling and key hold/release; held keys auto-release after 10 seconds |
| computer_batch | write | Batch up to 100 native actions, in order; releases held keys on completion |
| computer_display_mode | write | Change an active display to a mode returned by computer_displays |
| computer_capture | read | Capture a display, window or region as compressed JPEG; returns geometry and change hash |
| computer_ocr | read | Recognize visible screen text locally using Apple Vision |
| app_activate | write | Activate or switch to a running app |
| app_quit | write | Request application quit; unsaved work can require interaction |
| app_windows | read | List on-screen windows and screen coordinates |
| app_window | write | Resize, reposition or close a window belonging to an app |
| app_snapshot | read | Inspect structured Accessibility tree; element IDs expire after 120 seconds or next snapshot |
| app_find | read | Find accessible elements by title, label, description or value in a fresh snapshot |
| app_element | write | Interact with an element from the latest Accessibility snapshot |
| macos_applescript | write | Run AppleScript in the signed app. Arbitrary application execution requires shell opt-in and macOS Automation grants |
| macos_reveal | write | Reveal an authorized workspace item in Finder |
| macos_notification | write | Display a local notification using the signed app; macOS may suppress it |
| browser_tabs | read | List tabs in the agent-owned isolated browser; personal browser profiles are not attached |
| browser_open | write | Open a tab in the isolated browser |
| browser_close | write | Close a controlled browser tab |
| browser_navigate | write | Navigate a controlled tab |
| browser_viewport | write | Set a controlled browser tab viewport for desktop or mobile layout QA |
| browser_console | read | Read bounded console messages and uncaught page errors observed since this tab opened |
| browser_content | read | Read current page text or bounded DOM HTML |
| browser_snapshot | read | Read semantic accessibility snapshot of a controlled tab |
| browser_interact | write | Click, fill, select, check, hover, press or drag a unique DOM target |
| browser_evaluate | write | Execute JavaScript in the controlled page; requires separate local MCP_BROWSER_JS=1 authorization |
| browser_screenshot | read | Capture a controlled tab as JPEG |
| browser_network | read | Inspect bounded network request metadata, excluding headers, bodies and query strings |
| browser_upload | write | Upload a selected authorized workspace file through a unique file input |
| browser_downloads | read | List downloads initiated in agent browser |
| browser_download_save | write | Save a completed browser download inside workspace without overwrite |
| codex_list_threads | read | Optional official Codex App Server thread listing |
| codex_thread_create | write | Create an optional Codex thread; no turn runs until explicitly started |
| codex_thread_resume | write | Resume an existing optional Codex conversation |
| codex_thread_read | read | Read official Codex conversation state |
| codex_turn_start | write | Explicitly delegate a task to optional Codex integration |
| codex_turn_steer | write | Steer an active Codex turn |
| codex_turn_interrupt | write | Interrupt an optional Codex task |
| codex_events | read | Read streamed progress, diffs and pending approvals from optional Codex integration |
| codex_approval | write | Respond to a pending official Codex command/file approval; requires explicit decision |
| codex_changes | read | Inspect latest code diff notifications from this App Server connection |
| studio_open | read | Use this when the user wants an interactive Upwork workspace inside chat. Opens saved packages with demo preview, proposal, screening answers, research and QA. Call after building or updating a deliverable; omit project to list packages. Does not submit or publish. |
| studio_read | read | Use this to refresh an existing Studio component or inspect a saved application package. Returns current workspace data without rendering a new component. |
| studio_visual | read | Use this when the user wants a custom interactive diagram, dashboard, calculator, prototype or demo directly in chat. First write a self-contained HTML file in the workspace using files_write, then pass its path here. Bundle CSS and JavaScript inline; external assets and live API connections are not part of this offline preview. The original file remains available for normal deployment. Does not publish the file. |
| device_list | read | Discover locally registered devices and last observed heartbeat; remote routes use pinned SSH host keys |
| device_select | read | Verify a device and return its explicit device_id. Supply that ID on subsequent tool calls; selection never silently changes other conversations |
| device_health | read | Actively probe an enrolled device and refresh heartbeat |
| device_transfer | write | Transfer a small binary workspace file over authenticated encrypted SSH; destination must not exist |
| codex_delegate_readonly | write | Optional compatibility tool: submit read-only Codex job |
| codex_job_status | read | Read optional legacy job state |
