# Prints which programs are recording from a microphone right now, as one JSON line per change.
# Reads Windows Core Audio capture sessions (the same thing the mic icon in the taskbar uses).
# Never opens the microphone itself. Exits when the parent process goes away.
param([int]$ParentPid = 0)

$ErrorActionPreference = 'SilentlyContinue'
Add-Type -TypeDefinition @'
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Runtime.InteropServices;

namespace Thockyard {
  [ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] class MMDeviceEnumeratorCo {}

  [Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface IMMDeviceEnumerator {
    int EnumAudioEndpoints(int dataFlow, int stateMask, out IMMDeviceCollection devices);
  }
  [Guid("0BD7A1BE-7A1A-44DB-8397-CC5392387B5E"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface IMMDeviceCollection {
    int GetCount(out int count);
    int Item(int index, out IMMDevice device);
  }
  [Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface IMMDevice {
    int Activate(ref Guid iid, int clsCtx, IntPtr activationParams, [MarshalAs(UnmanagedType.IUnknown)] out object iface);
  }
  [Guid("77AA99A0-1BD6-484F-8BC7-2C654C9A9B6F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface IAudioSessionManager2 {
    int GetAudioSessionControl(IntPtr guid, int flags, out IntPtr control);
    int GetSimpleAudioVolume(IntPtr guid, int flags, out IntPtr volume);
    int GetSessionEnumerator(out IAudioSessionEnumerator sessions);
  }
  [Guid("E2F5BB11-0570-40CA-ACDD-3AA01277DEE8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface IAudioSessionEnumerator {
    int GetCount(out int count);
    int GetSession(int index, out IAudioSessionControl2 session);
  }
  [Guid("bfb7ff88-7239-4fc9-8fa2-07c950be9c6d"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface IAudioSessionControl2 {
    int GetState(out int state);
    int GetDisplayName(out IntPtr name);
    int SetDisplayName(IntPtr a, IntPtr b);
    int GetIconPath(out IntPtr path);
    int SetIconPath(IntPtr a, IntPtr b);
    int GetGroupingParam(out Guid g);
    int SetGroupingParam(IntPtr a, IntPtr b);
    int RegisterAudioSessionNotification(IntPtr n);
    int UnregisterAudioSessionNotification(IntPtr n);
    int GetSessionIdentifier(out IntPtr id);
    int GetSessionInstanceIdentifier(out IntPtr id);
    int GetProcessId(out uint pid);
  }

  public static class Mic {
    public static string[] Active() {
      var names = new SortedSet<string>();
      var en = (IMMDeviceEnumerator)new MMDeviceEnumeratorCo();
      IMMDeviceCollection devs;
      if (en.EnumAudioEndpoints(1, 1, out devs) != 0) return new string[0];
      int n; devs.GetCount(out n);
      var iid = typeof(IAudioSessionManager2).GUID;
      for (int i = 0; i < n; i++) {
        IMMDevice dev; devs.Item(i, out dev);
        object o;
        if (dev.Activate(ref iid, 23, IntPtr.Zero, out o) != 0) continue;
        var mgr = (IAudioSessionManager2)o;
        IAudioSessionEnumerator se;
        if (mgr.GetSessionEnumerator(out se) != 0) continue;
        int c; se.GetCount(out c);
        for (int j = 0; j < c; j++) {
          IAudioSessionControl2 s; se.GetSession(j, out s);
          int state; s.GetState(out state);
          if (state != 1) continue;
          uint pid; s.GetProcessId(out pid);
          if (pid == 0) continue;
          try { names.Add(Process.GetProcessById((int)pid).ProcessName); } catch { }
        }
      }
      var arr = new string[names.Count]; names.CopyTo(arr); return arr;
    }
  }
}
'@

$last = $null
while ($true) {
  if ($ParentPid -and -not (Get-Process -Id $ParentPid -ErrorAction SilentlyContinue)) { exit }
  $now = ([Thockyard.Mic]::Active() | ConvertTo-Json -Compress)
  if ($null -eq $now) { $now = '[]' }
  if ($now -notmatch '^\[') { $now = "[$now]" }
  if ($now -ne $last) { [Console]::Out.WriteLine($now); [Console]::Out.Flush(); $last = $now }
  Start-Sleep -Milliseconds 1500
}
