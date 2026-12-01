# Speaks the dialogue lines with the Windows Indian-English voices (Heera, Ravi). Reads voice-lines.json from timeline.mjs prep.
Add-Type -AssemblyName System.Runtime.WindowsRuntime
[void][Windows.Media.SpeechSynthesis.SpeechSynthesizer, Windows.Media.SpeechSynthesis, ContentType = WindowsRuntime]
[void][Windows.Storage.Streams.DataReader, Windows.Storage.Streams, ContentType = WindowsRuntime]
$asTask = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' } | Select-Object -First 1
function Wait-Op($op, [Type]$type) { $task = $asTask.MakeGenericMethod($type).Invoke($null, @($op)); [void]$task.Wait(); $task.Result }

$synth = [Windows.Media.SpeechSynthesis.SpeechSynthesizer]::new()
$all = [Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices
New-Item -ItemType Directory -Force public/vo | Out-Null
foreach ($l in (Get-Content voice-lines.json -Raw | ConvertFrom-Json)) {
  $synth.Voice = $all | Where-Object { $_.DisplayName -eq $l.voice } | Select-Object -First 1
  $text = [Security.SecurityElement]::Escape($l.say)
  $ssml = "<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='en-IN'><prosody rate='$($l.rate)' pitch='$($l.pitch)'>$text</prosody></speak>"
  $stream = Wait-Op ($synth.SynthesizeSsmlToStreamAsync($ssml)) ([Windows.Media.SpeechSynthesis.SpeechSynthesisStream])
  $reader = [Windows.Storage.Streams.DataReader]::new($stream.GetInputStreamAt(0))
  $n = [uint32]$stream.Size
  [void](Wait-Op ($reader.LoadAsync($n)) ([uint32]))
  $bytes = New-Object byte[] $n
  $reader.ReadBytes($bytes)
  [IO.File]::WriteAllBytes((Join-Path $PWD $l.file), $bytes)
  Write-Output "$($l.file)  $($l.say)"
}
