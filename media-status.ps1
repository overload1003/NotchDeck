$ErrorActionPreference = 'Stop'
try {
 Add-Type -AssemblyName System.Runtime.WindowsRuntime
 $null = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media.Control, ContentType=WindowsRuntime]
 $asTask = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.IsGenericMethodDefinition -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' } | Select-Object -First 1
 function Await($operation, $type) {
   $task = $asTask.MakeGenericMethod($type).Invoke($null,@($operation)); $task.Wait(); $task.Result
 }
 $manager = Await ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]::RequestAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager])
 $session = $manager.GetCurrentSession()
 if ($null -eq $session) { @{available=$false} | ConvertTo-Json -Compress; exit }
 $media = Await ($session.TryGetMediaPropertiesAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties, Windows.Media.Control, ContentType=WindowsRuntime])
 $art = $null
 try {
   if ($null -ne $media.Thumbnail) {
     $null = [Windows.Storage.Streams.IRandomAccessStreamWithContentType, Windows.Storage.Streams, ContentType=WindowsRuntime]
     $null = [Windows.Storage.Streams.DataReader, Windows.Storage.Streams, ContentType=WindowsRuntime]
     $stream = Await ($media.Thumbnail.OpenReadAsync()) ([Windows.Storage.Streams.IRandomAccessStreamWithContentType])
     try {
       if ($stream.Size -gt 0 -and $stream.Size -le 350000 -and $stream.ContentType -match '^image/(png|jpeg|jpg|webp)$') {
         $reader = [Windows.Storage.Streams.DataReader]::new($stream.GetInputStreamAt(0))
         try {
           $n = Await ($reader.LoadAsync([uint32]$stream.Size)) ([uint32])
           $bytes = New-Object byte[] $n; $reader.ReadBytes($bytes)
           $art = 'data:' + $stream.ContentType + ';base64,' + [Convert]::ToBase64String($bytes)
         } finally { $reader.Dispose() }
       }
     } finally { $stream.Dispose() }
   }
 } catch { $art = $null }
 @{art=$art; available=$true; title=$media.Title; artist=$media.Artist; album=$media.AlbumTitle; app=$session.SourceAppUserModelId; playback=$session.GetPlaybackInfo().PlaybackStatus.ToString()} | ConvertTo-Json -Compress
} catch { @{available=$false; error=$_.Exception.Message} | ConvertTo-Json -Compress }
