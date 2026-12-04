param([ValidateSet('List','Set','Validate')][string]$Action='List',[string]$Payload='')
$ErrorActionPreference='Stop'
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
using System.Collections.Generic;
using System.Diagnostics;
[ComImport,Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IDevices { [PreserveSig]int EnumAudioEndpoints(int flow,int mask,out IntPtr list); [PreserveSig]int GetDefaultAudioEndpoint(int flow,int role,out IDevice device); }
[ComImport,Guid("D666063F-1587-4E43-81F1-B948E807363F"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IDevice { [PreserveSig]int Activate(ref Guid iid,int ctx,IntPtr args,[MarshalAs(UnmanagedType.IUnknown)]out object obj); }
[ComImport,Guid("5CDF2C82-841E-4546-9722-0CF74078229A"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IEndpoint { [PreserveSig]int RegisterControlChangeNotify(IntPtr p); [PreserveSig]int UnregisterControlChangeNotify(IntPtr p); [PreserveSig]int GetChannelCount(out uint n); [PreserveSig]int SetMasterVolumeLevel(float v,ref Guid g); [PreserveSig]int SetMasterVolumeLevelScalar(float v,ref Guid g); [PreserveSig]int GetMasterVolumeLevel(out float v); [PreserveSig]int GetMasterVolumeLevelScalar(out float v); [PreserveSig]int SetChannelVolumeLevel(uint n,float v,ref Guid g); [PreserveSig]int SetChannelVolumeLevelScalar(uint n,float v,ref Guid g); [PreserveSig]int GetChannelVolumeLevel(uint n,out float v); [PreserveSig]int GetChannelVolumeLevelScalar(uint n,out float v); [PreserveSig]int SetMute([MarshalAs(UnmanagedType.Bool)]bool v,ref Guid g); [PreserveSig]int GetMute([MarshalAs(UnmanagedType.Bool)]out bool v); }
[ComImport,Guid("77AA99A0-1BD6-484F-8BC7-2C654C9A9B6F"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IManager { [PreserveSig]int GetAudioSessionControl(ref Guid g,uint flags,out IntPtr p); [PreserveSig]int GetSimpleAudioVolume(ref Guid g,uint flags,out IntPtr p); [PreserveSig]int GetSessionEnumerator(out ISessions e); }
[ComImport,Guid("E2F5BB11-0570-40CA-ACDD-3AA01277DEE8"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface ISessions { [PreserveSig]int GetCount(out int count); [PreserveSig]int GetSession(int i,[MarshalAs(UnmanagedType.IUnknown)]out object c); }
[ComImport,Guid("BFB7FF88-7239-4FC9-8FA2-07C950BE9C6D"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IControl { [PreserveSig]int GetState(out int s); [PreserveSig]int GetDisplayName([MarshalAs(UnmanagedType.LPWStr)]out string s); [PreserveSig]int SetDisplayName([MarshalAs(UnmanagedType.LPWStr)]string s,ref Guid g); [PreserveSig]int GetIconPath([MarshalAs(UnmanagedType.LPWStr)]out string s); [PreserveSig]int SetIconPath([MarshalAs(UnmanagedType.LPWStr)]string s,ref Guid g); [PreserveSig]int GetGroupingParam(out Guid g); [PreserveSig]int SetGroupingParam(ref Guid g,ref Guid c); [PreserveSig]int RegisterAudioSessionNotification(IntPtr p); [PreserveSig]int UnregisterAudioSessionNotification(IntPtr p); [PreserveSig]int GetSessionIdentifier([MarshalAs(UnmanagedType.LPWStr)]out string s); [PreserveSig]int GetSessionInstanceIdentifier([MarshalAs(UnmanagedType.LPWStr)]out string s); [PreserveSig]int GetProcessId(out uint pid); }
[ComImport,Guid("87CE5498-68D6-44E5-9215-6DA47EF883D8"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface ISimple { [PreserveSig]int SetMasterVolume(float v,ref Guid g); [PreserveSig]int GetMasterVolume(out float v); [PreserveSig]int SetMute([MarshalAs(UnmanagedType.Bool)]bool v,ref Guid g); [PreserveSig]int GetMute([MarshalAs(UnmanagedType.Bool)]out bool v); }
public class DeckAudio {
 public class Entry { public string id {get;set;} public string name {get;set;} public int volume {get;set;} public bool muted {get;set;} }
 static void Check(int hr){Marshal.ThrowExceptionForHR(hr);}
 static IDevice Device(int flow){var en=(IDevices)Activator.CreateInstance(Type.GetTypeFromCLSID(new Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")));IDevice dev;Check(en.GetDefaultAudioEndpoint(flow,1,out dev));return dev;}
 static object Activate(IDevice dev,Type type){Guid id=type.GUID;object value;Check(dev.Activate(ref id,23,IntPtr.Zero,out value));return value;}
 static IEndpoint Endpoint(int flow){return (IEndpoint)Activate(Device(flow),typeof(IEndpoint));}
 static Entry ReadEndpoint(int flow,string id,string name){var ep=Endpoint(flow);float vol;bool mute;Check(ep.GetMasterVolumeLevelScalar(out vol));Check(ep.GetMute(out mute));return new Entry{id=id,name=name,volume=(int)Math.Round(vol*100),muted=mute};}
 static ISessions Sessions(){var manager=(IManager)Activate(Device(0),typeof(IManager));ISessions s;Check(manager.GetSessionEnumerator(out s));return s;}
 public static Entry[] List(){var rows=new List<Entry>();try{rows.Add(ReadEndpoint(0,"output","Default output"));}catch{}try{rows.Add(ReadEndpoint(1,"mic","Default microphone"));}catch{}try{var sessions=Sessions();int count;Check(sessions.GetCount(out count));for(int i=0;i<count;i++){try{object obj;Check(sessions.GetSession(i,out obj));var c=(IControl)obj;var v=(ISimple)obj;string id,name;uint pid;int state;Check(c.GetState(out state));if(state==2)continue;Check(c.GetSessionInstanceIdentifier(out id));Check(c.GetProcessId(out pid));Check(c.GetDisplayName(out name));if(String.IsNullOrWhiteSpace(name)){try{name=Process.GetProcessById((int)pid).ProcessName;}catch{name=pid==0?"System sounds":"Application "+pid;}}float vol;bool mute;Check(v.GetMasterVolume(out vol));Check(v.GetMute(out mute));rows.Add(new Entry{id=id,name=name,volume=(int)Math.Round(vol*100),muted=mute});}catch{}}}catch{}return rows.ToArray();}
 public static void Set(string id,string property,int value){Guid g=Guid.Empty;float vol=Math.Max(0,Math.Min(100,value))/100f;if(id=="output"||id=="mic"){var ep=Endpoint(id=="output"?0:1);if(property=="volume")Check(ep.SetMasterVolumeLevelScalar(vol,ref g));else Check(ep.SetMute(value!=0,ref g));return;}var sessions=Sessions();int count;Check(sessions.GetCount(out count));for(int i=0;i<count;i++){object obj;Check(sessions.GetSession(i,out obj));string sid;var c=(IControl)obj;Check(c.GetSessionInstanceIdentifier(out sid));if(sid!=id)continue;var v=(ISimple)obj;if(property=="volume")Check(v.SetMasterVolume(vol,ref g));else Check(v.SetMute(value!=0,ref g));return;}throw new Exception("Audio session no longer exists. Refresh the mixer.");}
}
'@
if($Action -eq 'Validate'){ return }
if($Action -eq 'Set'){
 $d=[Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($Payload)) | ConvertFrom-Json
 if($d.property -notin @('volume','mute')){throw 'Invalid property'}
 [DeckAudio]::Set([string]$d.id,[string]$d.property,[int]$d.value)
}
ConvertTo-Json -InputObject @([DeckAudio]::List()) -Depth 3 -Compress
