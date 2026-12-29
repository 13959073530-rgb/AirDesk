$ErrorActionPreference='Stop'
Set-StrictMode -Version Latest
try {
  $root=Split-Path -Parent $PSScriptRoot
  $file=Join-Path $root 'backups\83NN-S9CN15WW-Live.json'
  if(Test-Path -LiteralPath $file){throw 'Already backed up'}
  $bio=Get-ItemProperty 'HKLM:\HARDWARE\DESCRIPTION\System\BIOS'
  if($bio.SystemProductName -ne '83NN' -or $bio.BIOSVersion -ne 'S9CN15WW'){throw 'Unexpected device'}
  $g=Get-CimInstance -Namespace root/wmi -ClassName LENOVO_GAMEZONE_DATA
  $f=Get-CimInstance -Namespace root/wmi -ClassName LENOVO_FAN_METHOD
  $o=Get-CimInstance -Namespace root/wmi -ClassName LENOVO_OTHER_METHOD
  function Read-Feature([uint32]$id){ (Invoke-CimMethod -InputObject $o -MethodName GetFeatureValue -Arguments @{IDs=$id}).Value }
  function Read-Mode { (Invoke-CimMethod -InputObject $g -MethodName GetSmartFanMode).Data }
  function Read-ActiveTable {
    foreach($p in @(@(1,1),@(1,4),@(2,5))){
      $t=Invoke-CimMethod -InputObject $f -MethodName Fan_Get_Table -Arguments @{FanID=[byte]$p[0];SensorID=[byte]$p[1]}
      [ordered]@{Fan=$p[0];Sensor=$p[1];FanSize=$t.FanTableSize;FanTable=$t.FanTable;SensorSize=$t.SensorTableSize;SensorTable=$t.SensorTable}
    }
  }
  $b=[ordered]@{Model=$bio.SystemProductName;BIOS=$bio.BIOSVersion;Time=(Get-Date -Format o);Mode=Read-Mode;FullSpeed=Read-Feature 0x04020000;Live=@(Read-ActiveTable)}
  try{$b.FanTest=@(Get-CimInstance -Namespace root/wmi -ClassName LENOVO_FAN_TEST_DATA|Select-Object NumOfFans,FanID,FanMaxSpeed,FanMinSpeed)}catch{$b.FanTestError=$_.Exception.Message}
  try{$b.FanCaps=@(Get-CimInstance -Namespace root/wmi -ClassName LENOVO_CAPABILITY_DATA_02|Where-Object {($_.IDs -shr 24) -eq 4}|Select-Object IDs,Capability,DataSize,DefaultValue)}catch{$b.CapError=$_.Exception.Message}
  $b.Samples=@(foreach($k in 1..5){
    [ordered]@{Time=(Get-Date -Format o);AC=(Get-CimInstance -Namespace root/wmi -ClassName BatteryStatus).PowerOnline;F1=Read-Feature 0x04030001;F2=Read-Feature 0x04030002;CPU=Read-Feature 0x05040000;GPU=Read-Feature 0x05050000}
    Start-Sleep -Milliseconds 900
  })
  if($b.Mode -ne (Read-Mode) -or ($b.Live|ConvertTo-Json -Compress -Depth 5) -ne (@(Read-ActiveTable)|ConvertTo-Json -Compress -Depth 5)){throw 'State changed during backup'}
  New-Item -ItemType Directory -Path (Split-Path -Parent $file) -Force | Out-Null
  $b | ConvertTo-Json -Depth 8 | Out-File -FilePath $file -Encoding utf8 -NoClobber
} catch { throw }
