---
id: wsrv-defender-antivirus-server-uitsluitingen
title: Microsoft Defender Antivirus op Windows Server configureren met aanbevolen roluitsluitingen
category: windows-server
subcategory: Beveiliging
description: Configureer Microsoft Defender Antivirus op Windows Server met cloudbeveiliging, PUA-blokkering en gerichte roluitsluitingen zonder de beveiliging te verzwakken.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, Microsoft Defender Antivirus, Security]
tags: [defender, antivirus, uitsluitingen, exclusions, mpcomputerstatus, mppreference, windows server, hardening, pua, malware]
wp: [P2-K1-W1, P2-K2-W1]
related: [windows-server-defender-for-servers-onboarding-concept, wsrv-defender-asr-regels-windows-server, windows-server-hardening-checklist]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Microsoft Defender Antivirus is standaard aanwezig op Windows Server 2022 en 2025 en biedt realtime malwaredetectie, cloudgedreven analyse en bescherming tegen ongewenste applicaties (PUA). Op servers met zware I/O-rollen zoals Active Directory, Hyper-V, SQL Server of back-upagents kunnen onnodige realtime-scans echter leiden tot hoge CPU-belasting, vergrendelde databasebestanden of vertraagde replicatie.

Windows Server past automatisch aanbevolen roluitsluitingen toe voor geïnstalleerde Windows-rollen (zoals AD DS, DNS, DHCP, File Services en Hyper-V), mits `DisableAutoExclusions` op `$false` staat. Voor aanvullende workloads zoals databases, back-uprepositories of maatwerkapplicaties voeg je gericht pad-, extensie- of procesuitsluitingen toe met `Add-MpPreference`, altijd zo specifiek mogelijk.

| Cmdlet | Functie | Invloed op systeem | Gebruiksmoment |
| --- | --- | --- | --- |
| `Get-MpComputerStatus` | Toont realtime-status, handtekeningversie en enginestatus | Alleen lezen | Controle van huidige beveiligingsstatus |
| `Get-MpPreference` | Toont actieve instellingen en geconfigureerde uitsluitingen | Alleen lezen | Audit van huidig beleid en uitzonderingen |
| `Set-MpPreference` | Wijzigt algemene Defender-instellingen (cloud, PUA, netwerk) | Wijzigt beleid | Baseline-configuratie en hardening |
| `Add-MpPreference` | Voegt pad-, extensie- of procesuitsluitingen toe | Wijzigt beleid | Rolspecifieke uitsluitingen voor applicaties |
| `Update-MpSignature` | Werkt virusdefinities direct bij | Haalt updates op | Voor een scan of direct na installatie |

## Stappenplan

Controleer eerst of Microsoft Defender Antivirus actief is, of automatische serverroluitsluitingen aan staan en welke uitsluitingen momenteel zijn ingesteld.

```powershell safe
Get-MpComputerStatus | Select-Object AMServiceEnabled, AntivirusEnabled, RealTimeProtectionEnabled, AntivirusSignatureVersion, AntivirusSignatureLastUpdated
Get-MpPreference | Select-Object DisableAutoExclusions, PUAProtection, MAPSReporting, ExclusionPath, ExclusionProcess, ExclusionExtension
```

Schakel vervolgens de aanbevolen beveiligingsopties in, waaronder cloudbeveiliging (`MAPSReporting`), PUA-blokkering (`PUAProtection`) en automatische roluitsluitingen. Werk daarna direct de definities bij.

```powershell change admin
Set-MpPreference -DisableRealtimeMonitoring $false
Set-MpPreference -DisableAutoExclusions $false
Set-MpPreference -MAPSReporting Advanced
Set-MpPreference -SubmitSamplesConsent SendSafeSamples
Set-MpPreference -PUAProtection Enabled
Set-MpPreference -EnableNetworkProtection Enabled

Update-MpSignature
```

Voeg tot slot alleen strikt noodzakelijke, specifieke uitsluitingen toe voor bijvoorbeeld een SQL-databasemap of back-upagent. Vermijd brede uitsluitingen zoals `C:\` of `*.exe`.

```powershell change admin
Add-MpPreference -ExclusionPath "D:\SQLData", "E:\SQLLogs"
Add-MpPreference -ExclusionExtension ".mdf", ".ldf", ".ndf"
Add-MpPreference -ExclusionProcess "C:\Program Files\Microsoft SQL Server\MSSQL16.MSSQLSERVER\MSSQL\Binn\sqlservr.exe"
```

## Voorbeeld

Onderstaande uitvoer op `SRV-SQL01.contoso.local` toont de gecontroleerde status en de toegevoegde uitsluitingen na configuratie.

```text output
PS C:\> Get-MpComputerStatus | Select-Object AMServiceEnabled, RealTimeProtectionEnabled, AntivirusSignatureVersion

AMServiceEnabled          : True
RealTimeProtectionEnabled : True
AntivirusSignatureVersion : 1.421.1142.0

PS C:\> Get-MpPreference | Select-Object DisableAutoExclusions, PUAProtection, ExclusionPath, ExclusionExtension

DisableAutoExclusions : False
PUAProtection         : 1
ExclusionPath         : {D:\SQLData, E:\SQLLogs}
ExclusionExtension    : {.mdf, .ldf, .ndf}
```

## Veelvoorkomende fouten

- **Te brede uitsluitingen ingesteld:** Het uitsluiten van een hele schijf (`C:\`) of map als `C:\Windows\Temp` maakt de server kwetsbaar voor malware. Sluit uitsluitend exacte applicatiemappen en volledige procespaden uit.
- **Instellingen worden overschreven door GPO of Defender for Endpoint:** Wanneer Group Policy of Intune/Security Management actief is, worden lokale wijzigingen via `Set-MpPreference` bij de volgende policy-refresh overschreven. Beheer uitsluitingen in dat geval centraal.
- **Tamper Protection blokkeert lokale wijzigingen:** Als Tamper Protection via Microsoft Defender for Endpoint is ingeschakeld, mislukken lokale `Set-MpPreference`-aanpassingen zonder foutmelding of met een toegangsweigering. Pas het beleid dan aan via het centrale beheerportaal.
- **Vergeten dat automatische roluitsluitingen niet voor derden gelden:** Windows Server sluit ingebouwde rollen zoals AD DS en Hyper-V automatisch uit, maar geen applicaties van derden zoals SQL Server, Veeam of IIS-maatwerk.

## Controle achteraf

Controleer of realtime-bescherming actief is, of alle uitsluitingen exact volgens ontwerp staan en of er geen foutmeldingen in het Defender-logboek staan.

```powershell safe
Get-MpComputerStatus | Select-Object RealTimeProtectionEnabled, BehaviorMonitorEnabled, IoavProtectionEnabled, NISEnabled
Get-MpPreference | Select-Object ExclusionPath, ExclusionExtension, ExclusionProcess, PUAProtection, EnableNetworkProtection
Get-WinEvent -LogName "Microsoft-Windows-Windows Defender/Operational" -MaxEvents 10 | Select-Object TimeCreated, Id, LevelDisplayName, Message
```

Verifieer dat `RealTimeProtectionEnabled` en `BehaviorMonitorEnabled` op `True` staan, dat `PUAProtection` de waarde `1` (Enabled) heeft en dat uitsluitend de geautoriseerde paden en processen in de uitvoer voorkomen.
---
id: wsrv-defender-asr-regels-windows-server
title: Attack Surface Reduction (ASR)-regels op Windows Server testen in auditmodus en activeren
category: windows-server
subcategory: Beveiliging
description: Test Attack Surface Reduction-regels veilig in auditmodus op Windows Server, analyseer gebeurtenissen en schakel daarna blokkering in.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, Microsoft Defender Antivirus, ASR]
tags: [asr, attack surface reduction, defender, auditmodus, lsass, hardening, powershell, eventlog, windows server, malwarepreventie]
wp: [P2-K1-W1, P2-K2-W1]
related: [wsrv-defender-antivirus-server-uitsluitingen, wsrv-lsa-protection-runasppl-server, windows-server-defender-for-servers-onboarding-concept, windows-server-hardening-checklist]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Attack Surface Reduction (ASR)-regels beperken veelgebruikte aanvalstechnieken zoals het uitlezen van referenties uit `lsass.exe`, misbruik van kwetsbare drivers en ongewenste processtarts via WMI of PsExec. Op Windows Server zijn ASR-regels een krachtige verdedigingslaag naast klassieke virusdetectie, omdat ze risicovol gedrag stoppen nog voordat een specifieke malwarehandtekening bekend is.

Omdat sommige beheertools en monitoringagents legitiem gebruikmaken van WMI of specifieke drivers, mag je ASR-regels op productieservers nooit direct op blokkeren zetten. Je schakelt ze eerst in op `AuditMode` (waarde `2`), controleert gedurende enkele dagen Event ID `1122` in het Defender-logboek, voegt waar nodig gerichte ASR-uitsluitingen toe en schakelt daarna pas over naar `Enabled` (waarde `1`).

| ASR-regel GUID | Beschrijving | Aanbevolen startmodus | Risico bij directe blokkering |
| --- | --- | --- | --- |
| `9e6c4e1f-7d60-472f-ba1a-a39ef669e4b2` | Blokkeer credential stealing uit LSASS (`lsass.exe`) | AuditMode (`2`) | Laag (soms monitoring/AV-agents) |
| `56a863a9-875e-4185-98a7-b882c64b5ce5` | Blokkeer misbruik van kwetsbare gesigneerde drivers | AuditMode (`2`) | Laag tot gemiddeld |
| `d1e49aac-8f56-4280-b9ba-993a6d77406c` | Blokkeer processtarts via PsExec en WMI-commando's | AuditMode (`2`) | Hoog (beheer- en patchtools) |
| `b2b3f03d-6a65-4f7b-a9c7-1c7ef74a9ba4` | Blokkeer niet-vertrouwde processen vanaf USB | Enabled (`1`) | Zeer laag op servers |

## Stappenplan

Controleer eerst of Microsoft Defender Antivirus actief is met realtime-bescherming en welke ASR-regels eventueel al geconfigureerd zijn.

```powershell safe
Get-MpComputerStatus | Select-Object RealTimeProtectionEnabled, AMRunningMode
Get-MpPreference | Select-Object AttackSurfaceReductionRules_Ids, AttackSurfaceReductionRules_Actions, AttackSurfaceReductionOnlyExclusions
```

Configureer vervolgens een basisset serverrelevante ASR-regels in auditmodus (`AuditMode`). Zo registreert Windows Server elke potentiële blokkering zonder productieprocessen te verstoren.

```powershell change admin
$asrRegels = @(
    "9e6c4e1f-7d60-472f-ba1a-a39ef669e4b2", # LSASS credential stealing
    "56a863a9-875e-4185-98a7-b882c64b5ce5", # Kwetsbare drivers
    "d1e49aac-8f56-4280-b9ba-993a6d77406c", # PsExec en WMI processtarts
    "b2b3f03d-6a65-4f7b-a9c7-1c7ef74a9ba4"  # Niet-vertrouwde USB-processen
)

foreach ($id in $asrRegels) {
    Add-MpPreference -AttackSurfaceReductionRules_Ids $id -AttackSurfaceReductionRules_Actions AuditMode
}
```

Analyseer na de testperiode de auditgebeurtenissen (Event ID `1122`). Voeg voor legitieme beheertools indien nodig een gerichte ASR-uitsluiting toe en schakel gevalideerde regels daarna om naar `Enabled`.

```powershell change admin
# Alleen toevoegen als auditlogs een legitiem beheerproces tonen
Add-MpPreference -AttackSurfaceReductionOnlyExclusions "C:\Program Files\MonitoringAgent\agent.exe"

# Gevalideerde regels activeren naar blokkeren
Add-MpPreference -AttackSurfaceReductionRules_Ids "9e6c4e1f-7d60-472f-ba1a-a39ef669e4b2" -AttackSurfaceReductionRules_Actions Enabled
Add-MpPreference -AttackSurfaceReductionRules_Ids "b2b3f03d-6a65-4f7b-a9c7-1c7ef74a9ba4" -AttackSurfaceReductionRules_Actions Enabled
```

## Voorbeeld

Onderstaande voorbeelduitvoer op `SRV-APP01.contoso.local` laat zien hoe actieve ASR-regels en auditgebeurtenissen (Event ID `1122`) worden uitgelezen.

```text output
PS C:\> $pref = Get-MpPreference
PS C:\> for ($i = 0; $i -lt $pref.AttackSurfaceReductionRules_Ids.Count; $i++) {
>>     [PSCustomObject]@{
>>         RuleId = $pref.AttackSurfaceReductionRules_Ids[$i]
>>         Action = $pref.AttackSurfaceReductionRules_Actions[$i]
>>     }
>> }

RuleId                               Action
------                               ------
9e6c4e1f-7d60-472f-ba1a-a39ef669e4b2      1
56a863a9-875e-4185-98a7-b882c64b5ce5      2
d1e49aac-8f56-4280-b9ba-993a6d77406c      2
b2b3f03d-6a65-4f7b-a9c7-1c7ef74a9ba4      1

PS C:\> Get-WinEvent -FilterHashtable @{LogName="Microsoft-Windows-Windows Defender/Operational"; Id=1122} -MaxEvents 2 | Format-List TimeCreated, Id, Message

TimeCreated : 9-12-2026 10:14:22
Id          : 1122
Message     : Microsoft Defender Exploit Guard has audited an operation that is not allowed by your IT administrator.
              ID: D1E49AAC-8F56-4280-B9BA-993A6D77406C
              Path: C:\Windows\System32\wbem\WmiPrvSE.exe
```

## Veelvoorkomende fouten

- **ASR-regels werken niet door uitgeschakelde cloud- of realtimebeveiliging:** ASR vereist dat Microsoft Defender Antivirus als primaire AV met `RealTimeProtectionEnabled` actief is. In passieve modus worden ASR-regels niet afgedwongen.
- **Verkeerde interpretatie van actiewaarden:** In `Get-MpPreference` wordt `Disabled` getoond als `0`, `Enabled` als `1`, `AuditMode` als `2` en `Warn` als `6`. Controleer deze numerieke waarden bij scripts.
- **Te brede algemene AV-uitsluitingen gebruikt in plaats van ASR-uitsluitingen:** Gebruik `AttackSurfaceReductionOnlyExclusions` voor specifieke ASR-uitzonderingen, zodat normale malwaredetectie op dat bestand wel actief blijft.
- **Direct blokkeren van WMI/PsExec op managementservers:** Patch- en monitoringplatformen gebruiken vaak WMI-calls; activeer regel `d1e49aac-...` pas na volledige auditcontrole.

## Controle achteraf

Controleer de actieve regelstatus en zoek naar recente blokkerings- (`1121`) en auditmeldingen (`1122`) in het Defender-gebeurtenislogboek.

```powershell safe
$p = Get-MpPreference
0..($p.AttackSurfaceReductionRules_Ids.Count - 1) | ForEach-Object {
    [PSCustomObject]@{
        RuleId = $p.AttackSurfaceReductionRules_Ids[$_]
        Action = switch ($p.AttackSurfaceReductionRules_Actions[$_]) { 0 {'Disabled'} 1 {'Enabled'} 2 {'AuditMode'} 6 {'Warn'} }
    }
}

Get-WinEvent -FilterHashtable @{LogName="Microsoft-Windows-Windows Defender/Operational"; Id=1121,1122} -MaxEvents 15 -ErrorAction SilentlyContinue |
    Select-Object TimeCreated, Id, Message
```

Controleer dat alle gewenste GUID's op `AuditMode` of `Enabled` staan en dat er geen onverwachte Event ID `1121`-blokkeringen optreden voor kritieke serverdiensten.
---
id: wsrv-wdac-app-control-for-business-server
title: App Control for Business (WDAC) basisbeleid maken en testen op Windows Server
category: windows-server
subcategory: Beveiliging
description: Maak een App Control for Business (WDAC)-basisbeleid op Windows Server, activeer het in auditmodus en valideer geblokkeerde binaries via CodeIntegrity-logs.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, WDAC, App Control for Business, ConfigCI]
tags: [wdac, app control, code integrity, configci, new-cipolicy, citool, allowlisting, auditmodus, hardening, windows server]
wp: [P2-K1-W1, P2-K2-W1]
related: [windows-server-hardening-checklist, wsrv-defender-asr-regels-windows-server, wsrv-sysmon-installeren-configureren-server]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

App Control for Business — voorheen Windows Defender Application Control (WDAC) — dwingt op kernel- en gebruikersniveau af dat uitsluitend vertrouwde, gesigneerde of expliciet toegestane executables, DLL's en scripts op een Windows Server mogen starten. Daarmee voorkom je de uitvoering van onbekende ransomware, ongeautoriseerde beheertools en kwaadaardige scripts, zelfs wanneer een account beheerrechten heeft.

Het opstellen van een goed App Control-beleid begint op een schone referentieserver met de ingebouwde PowerShell-module `ConfigCI`. Je genereert een XML-beleid op basis van een standaard Windows-sjabloon of systeemscan, schakelt expliciet **Audit Mode** (optie `3`) in, converteert de XML naar een binair `.cip`-bestand en laadt het beleid met `CiTool` (op Windows Server 2022/2025) zodat je zonder onderbreking alle auditgebeurtenissen kunt analyseren.

| Cmdlet / Tool | Functie | Uitvoer / Effect | Belangrijke aandachtspunten |
| --- | --- | --- | --- |
| `New-CIPolicy` | Genereert basisbeleid (XML) via scan of sjabloon | `.xml`-beleidsbestand | Gebruik `-Level Publisher` met `-Fallback Hash` |
| `Set-RuleOption` | Schakelt beleidsopties in of uit (zoals Audit Mode) | Past XML-beleid aan | Optie `3` = Audit Mode, optie `0` = UMCI |
| `ConvertFrom-CIPolicy` | Converteert XML-beleid naar binair `.cip`-formaat | `.cip`-bestand | Nodig om beleid door Windows te laten laden |
| `CiTool` | Activeert, verwijdert en toont actieve WDAC-policies | Live beleidsstatus | Vervangt handmatig kopiëren + herstart bij ondersteunde policies |

## Stappenplan

Controleer eerst welke App Control-beleidsbestanden eventueel al actief zijn en bekijk de aanwezige Microsoft-voorbeeldsjablonen in `C:\Windows\schemas\CodeIntegrity\ExamplePolicies`.

```powershell safe
CiTool --list-policies
Get-ChildItem -Path "C:\Windows\schemas\CodeIntegrity\ExamplePolicies" -Filter "*.xml" | Select-Object Name
```

Maak een werkmap aan, genereer een basisbeleid op basis van het ingebouwde `DefaultWindows_Audit.xml`-sjabloon (of een scan van `C:\Program Files`) en stel de benodigde beleidsopties in voor veilig testen in auditmodus.

```powershell change admin
$werkmap = "C:\WDAC\AuditTest"
New-Item -Path $werkmap -ItemType Directory -Force | Out-Null

# Kopieer standaard Windows-auditsjabloon en genereer nieuw beleid met eigen PolicyID
$basisXml = Join-Path $werkmap "ServerBasisAudit.xml"
Copy-Item -Path "C:\Windows\schemas\CodeIntegrity\ExamplePolicies\DefaultWindows_Audit.xml" -Destination $basisXml -Force
Set-CIPolicyIdInfo -FilePath $basisXml -ResetPolicyID -PolicyName "SRV-Basis-Audit-2026"

# Zorg dat Audit Mode (3), UMCI (0) en Update Policy No Reboot (16) actief zijn
Set-RuleOption -FilePath $basisXml -Option 0
Set-RuleOption -FilePath $basisXml -Option 3
Set-RuleOption -FilePath $basisXml -Option 16

# Converteer naar binair .cip-bestand
$policyId = ([xml](Get-Content $basisXml)).SiPolicy.PolicyID
$cipPad = Join-Path $werkmap "$policyId.cip"
ConvertFrom-CIPolicy -XmlFilePath $basisXml -BinaryFilePath $cipPad
```

Activeer het binaire beleid vervolgens met `CiTool` zodat Windows Server direct begint met het loggen van auditgebeurtenissen (Event ID `3076`).

```powershell change admin
CiTool --update-policy $cipPad --json
```

## Voorbeeld

Onderstaande uitvoer op `SRV-APP02.contoso.local` toont het activeren van het auditbeleid met `CiTool` en een daaropvolgende auditmelding in het `CodeIntegrity`-logboek.

```text output
PS C:\> CiTool --update-policy "C:\WDAC\AuditTest\{A1B2C3D4-1122-3344-5566-778899AABBCC}.cip" --json
{"OperationResult":0}

PS C:\> Get-WinEvent -FilterHashtable @{LogName="Microsoft-Windows-CodeIntegrity/Operational"; Id=3076} -MaxEvents 1 | Format-List TimeCreated, Id, Message

TimeCreated : 9-12-2026 11:05:40
Id          : 3076
Message     : Code Integrity determined that a process (\Device\HarddiskVolume3\Windows\System32\WindowsPowerShell\v1.0\powershell.exe) attempted to load \Device\HarddiskVolume3\Tools\custom-helper.dll that did not meet the Enterprise signing level requirements. However, due to code integrity auditing policy, the image was allowed to load.
```

## Veelvoorkomende fouten

- **Audit Mode (optie `3`) vergeten bij het eerste beleid:** Zonder optie `3` gaat het beleid direct in afdwingmodus (enforced), waardoor niet-gesigneerde serverapplicaties of beheerscripts onmiddellijk stoppen of een server niet goed doorstart.
- **Vergeten van PowerShell Constrained Language Mode:** Zodra User Mode Code Integrity (UMCI, optie `0`) actief is in afdwingmodus, schakelt PowerShell automatisch over naar Constrained Language Mode voor niet-vertrouwde scripts. Onderteken beheerscripts met een intern code-signing-certificaat.
- **Oude beleidsbestanden achterlaten in `CiPolicies\Active`:** Verwijder verouderde testpolicies altijd netjes met `CiTool --remove-policy "{PolicyID}"` zodat er geen conflicterende regels actief blijven.
- **Te snel vertrouwen op Hash-regels:** Hash-regels breken bij elke applicatie-update. Gebruik bij voorkeur `Publisher`- of `FilePublisher`-regels en bewaar `Hash` alleen als fallback voor ongesigneerde binaries.

## Controle achteraf

Controleer met `CiTool` of het beleid geladen is en in auditmodus draait (`IsEnforced: false`), en inspecteer Event ID `3076` (audit) en `3077` (blokkering) in het CodeIntegrity-logboek.

```powershell safe
CiTool --list-policies --json
Get-WinEvent -FilterHashtable @{LogName="Microsoft-Windows-CodeIntegrity/Operational"; Id=3076,3077,3099} -MaxEvents 10 -ErrorAction SilentlyContinue |
    Select-Object TimeCreated, Id, Message
```

Controleer in de JSON-uitvoer dat `IsOnDisk` en `IsEnforced` overeenkomen met de gewenste teststatus (`IsEnforced: false` in auditmodus) en dat Event ID `3099` de succesvolle beleidsvernieuwing bevestigt.
---
id: wsrv-smb-ntlm-restrictie-audit-gpo
title: NTLMv1 blokkeren en NTLM-verkeer auditen op domeincontrollers en member servers
category: windows-server
subcategory: Beveiliging
description: Schakel het onveilige NTLMv1-protocol uit en activeer NTLM-auditing op domeincontrollers en member servers via Group Policy en PowerShell.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, Active Directory, Group Policy, PowerShell, NTLM]
tags: [ntlm, ntlmv1, ntlmv2, kerberos, lmcompatibilitylevel, gpo, audit, hardening, active directory, authenticatie]
wp: [B1-K2-W2, P2-K1-W1]
related: [gpo-beheer-powershell, windows-server-hardening-checklist, windows-server-event-subscriptions-wec-wef, wsrv-lsa-protection-runasppl-server]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

NTLMv1 en LM zijn verouderde authenticatieprotocollen die kwetsbaar zijn voor offline kraken en relay-aanvallen. Ook NTLMv2 heeft beveiligingsbeperkingen ten opzichte van Kerberos. Op Windows Server is de eerste essentiële hardening-stap het afdwingen van minimaal NTLMv2 (`LmCompatibilityLevel = 5`), gevolgd door het systematisch auditen van al het resterende NTLM-verkeer in het domein.

Door NTLM-auditing in te schakelen op zowel domeincontrollers (`AuditNTLMInDomain`) als member servers (`AuditReceivingNTLMTraffic` en `RestrictSendingNTLMTraffic`), breng je exact in kaart welke applicaties, printers of scripts nog op NTLM terugvallen in plaats van Kerberos. Pas nadat het auditlogboek leeg is, kun je overwegen NTLM op specifieke servers volledig te blokkeren.

| Registerwaarde | Locatie | Waarde | Effect |
| --- | --- | --- | --- |
| `LmCompatibilityLevel` | `HKLM\SYSTEM\CurrentControlSet\Control\Lsa` | `5` | Alleen NTLMv2 verzenden; LM en NTLMv1 weigeren |
| `AuditReceivingNTLMTraffic` | `HKLM\SYSTEM\CurrentControlSet\Control\Lsa\MSV1_0` | `2` | Audit alle inkomende NTLM-authenticaties op de server |
| `RestrictSendingNTLMTraffic` | `HKLM\SYSTEM\CurrentControlSet\Control\Lsa\MSV1_0` | `1` | Audit alle uitgaande NTLM-aanvragen vanaf de server |
| `AuditNTLMInDomain` | `HKLM\SYSTEM\CurrentControlSet\Services\Netlogon\Parameters` | `7` | Audit alle NTLM-authenticaties in het domein (alleen op DC's) |

## Stappenplan

Controleer eerst de huidige NTLM-instellingen op de lokale server en kijk of er al recente NTLM-gebeurtenissen worden gelogd.

```powershell safe
Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\Lsa" -Name LmCompatibilityLevel -ErrorAction SilentlyContinue
Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\Lsa\MSV1_0" -Name AuditReceivingNTLMTraffic, RestrictSendingNTLMTraffic -ErrorAction SilentlyContinue
Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Services\Netlogon\Parameters" -Name AuditNTLMInDomain -ErrorAction SilentlyContinue
```

Maak op een domeincontroller of beheerstation een nieuwe GPO aan voor servers en stel de registerwaarden via `Set-GPRegistryValue` in. Koppel de GPO eerst aan een test-OU.

```powershell change admin
Import-Module GroupPolicy

$gpoNaam = "SEC-Servers-NTLM-Hardening-Audit"
New-GPO -Name $gpoNaam -Comment "Blokkeert NTLMv1 en activeert NTLM-auditing" | Out-Null

# NTLMv1 en LM weigeren (Send NTLMv2 response only. Refuse LM & NTLM)
Set-GPRegistryValue -Name $gpoNaam `
    -Key "HKLM\SYSTEM\CurrentControlSet\Control\Lsa" `
    -ValueName "LmCompatibilityLevel" -Type DWord -Value 5

# Inkomend en uitgaand NTLM-verkeer auditen op member servers
Set-GPRegistryValue -Name $gpoNaam `
    -Key "HKLM\SYSTEM\CurrentControlSet\Control\Lsa\MSV1_0" `
    -ValueName "AuditReceivingNTLMTraffic" -Type DWord -Value 2

Set-GPRegistryValue -Name $gpoNaam `
    -Key "HKLM\SYSTEM\CurrentControlSet\Control\Lsa\MSV1_0" `
    -ValueName "RestrictSendingNTLMTraffic" -Type DWord -Value 1

# Koppel de GPO aan de test-OU voor servers
New-GPLink -Name $gpoNaam -Target "OU=TestServers,DC=contoso,DC=local"
```

Configureer op de `Default Domain Controllers Policy` (of een aparte DC-beveiligings-GPO) aanvullend `AuditNTLMInDomain` op waarde `7` om domeinbreed alle NTLM-verzoeken te loggen.

```powershell change admin
Set-GPRegistryValue -Name "SEC-DC-NTLM-Audit" `
    -Key "HKLM\SYSTEM\CurrentControlSet\Services\Netlogon\Parameters" `
    -ValueName "AuditNTLMInDomain" -Type DWord -Value 7
```

## Voorbeeld

Onderstaande uitvoer op domeincontroller `SRV-DC01.contoso.local` toont Event ID `8004` in het `Microsoft-Windows-NTLM/Operational`-logboek na het toepassen van de GPO met `gpupdate /force`.

```text output
PS C:\> Get-WinEvent -FilterHashtable @{LogName="Microsoft-Windows-NTLM/Operational"; Id=8004} -MaxEvents 1 | Format-List TimeCreated, Id, Message

TimeCreated : 9-12-2026 11:32:18
Id          : 8004
Message     : Domain Controller Blocked Audit: Audit NTLM authentication to this domain controller.
              Secure Channel name: SRV-FS01
              User name: svc_scanner
              Domain name: CONTOSO
              Workstation name: PRINT-GW01
              Secure Channel type: 2
```

## Veelvoorkomende fouten

- **Verouderde netwerkscanners of NAS-apparaten verliezen toegang:** Oudere SMBv1/NTLMv1-apparaten kunnen niet meer aanmelden bij `LmCompatibilityLevel = 5`. Inventariseer eerst Event ID `4624` in het Security-logboek met `LmPackageName` gelijk aan `NTLM V1` voordat je de GPO breed uitrolt.
- **Verbindingen via IP-adres forceren NTLM:** Kerberos vereist een FQDN en een geldige Service Principal Name (SPN). Vervang `\\10.0.10.20\Share` in scripts en drive mappings door `\\srv-fs01.contoso.local\Share`.
- **Vergeten dat `AuditNTLMInDomain` alleen op domeincontrollers werkt:** Het instellen van `AuditNTLMInDomain` op member servers heeft geen effect; gebruik daarvoor `AuditReceivingNTLMTraffic` en `RestrictSendingNTLMTraffic`.
- **Te snel NTLM volledig blokkeren (`RestrictSendingNTLMTraffic = 2`):** Schakel volledige blokkering pas in nadat alle applicaties, failovers en monitoringagents aantoonbaar via Kerberos authenticeren.

## Controle achteraf

Controleer op een doelserver dat de GPO is toegepast en lees de meest recente NTLM-auditgebeurtenissen (Event ID `8001`, `8002` en `8004`) uit.

```powershell safe
Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\Lsa" -Name LmCompatibilityLevel
Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\Lsa\MSV1_0" -Name AuditReceivingNTLMTraffic, RestrictSendingNTLMTraffic
Get-WinEvent -FilterHashtable @{LogName="Microsoft-Windows-NTLM/Operational"; Id=8001,8002,8004} -MaxEvents 10 -ErrorAction SilentlyContinue |
    Select-Object TimeCreated, Id, Message
```

Controleer dat `LmCompatibilityLevel` op `5` staat, dat de auditwaarden correct zijn gezet en dat Event ID `8001`/`8002`/`8004` daadwerkelijk verschijnen bij een testaanmelding via IP-adres.
---
id: wsrv-lsa-protection-runasppl-server
title: Local Security Authority (LSA) Protection (RunAsPPL) inschakelen tegen geheugendumps
category: windows-server
subcategory: Beveiliging
description: Bescherm het LSASS-proces op Windows Server met RunAsPPL tegen ongeautoriseerde geheugendumps en niet-gesigneerde DLL-injecties.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, LSA Protection, Security, Group Policy]
tags: [lsa, lsass, runasppl, ppl, credential theft, hardening, windows server, codeintegrity, uefi, geheugendump]
wp: [P2-K1-W1, P2-K2-W1]
related: [wsrv-defender-asr-regels-windows-server, wsrv-smb-ntlm-restrictie-audit-gpo, windows-server-hardening-checklist]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het proces `lsass.exe` (Local Security Authority Subsystem Service) bewaart wachtwoordhashes, Kerberos-tickets en sessiereferenties in het werkgeheugen. Aanvallers met lokale beheerrechten proberen daarom vaak het geheugen van `lsass.exe` uit te lezen met tools voor credential dumping of eigen DLL's in het proces te injecteren.

Door LSA Protection (`RunAsPPL`) in te schakelen, draait `lsass.exe` als een **Protected Process Light (PPL)**. Niet-beschermde processen — zelfs wanneer ze als `SYSTEM` of `Administrator` draaien — kunnen het geheugen van `lsass.exe` dan niet meer lezen en alleen correct door Microsoft ondertekende plug-ins mogen nog in LSA worden geladen. Op Windows Server 2022 en 2025 kun je kiezen tussen inschakelen met UEFI-vergrendeling (`1`) of zonder UEFI-vergrendeling (`2`).

| Registerwaarde (`RunAsPPL`) | Betekenis | Herstel zonder fysieke toegang | Aanbevolen gebruik |
| --- | --- | --- | --- |
| `0` (of afwezig) | LSA Protection uitgeschakeld | N.v.t. | Niet aanbevolen voor productieservers |
| `1` | Ingeschakeld met UEFI-variabele lock | Vereist UEFI-verwijdering bij fysieke/console-toegang | Fysieke servers en hoog-risico DC's |
| `2` | Ingeschakeld zonder UEFI-vergrendeling | Direct aanpasbaar via register/GPO + herstart | Virtuele servers en beheerde omgevingen |

## Stappenplan

Controleer eerst de huidige instelling van `RunAsPPL` en of er niet-standaard authenticatiepakketten of password filters zijn geladen die mogelijk niet door Microsoft zijn ondertekend.

```powershell safe
Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\Lsa" -Name RunAsPPL, "Authentication Packages", "Notification Packages", "Security Packages" -ErrorAction SilentlyContinue
Get-CimInstance -ClassName Win32_DeviceGuard -Namespace "root\Microsoft\Windows\DeviceGuard" | Select-Object SecurityServicesConfigured, SecurityServicesRunning
```

Schakel LSA Protection in via het register (of via een GPO met `Set-GPRegistryValue`). Gebruik waarde `2` op virtuele servers zodat het beleid centraal beheerbaar blijft, of `1` wanneer UEFI-vergrendeling vereist is. Een herstart is nodig om de wijziging actief te maken.

```powershell change admin
# Lokaal inschakelen op een test- of member server (zonder UEFI-lock)
New-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\Lsa" `
    -Name "RunAsPPL" `
    -Value 2 `
    -PropertyType DWord `
    -Force

# Herstart plannen tijdens onderhoudsvenster
Restart-Computer -Confirm
```

Voor centrale uitrol in Active Directory voeg je dezelfde instelling toe aan een server-GPO.

```powershell change admin
Import-Module GroupPolicy
Set-GPRegistryValue -Name "SEC-Servers-LSA-Protection" `
    -Key "HKLM\SYSTEM\CurrentControlSet\Control\Lsa" `
    -ValueName "RunAsPPL" `
    -Type DWord `
    -Value 2
```

## Voorbeeld

Onderstaande uitvoer op `SRV-DC01.contoso.local` toont de bevestiging in het `System`-logboek (Event ID `12` van bron `Wininit`) direct na de herstart.

```text output
PS C:\> Get-WinEvent -FilterHashtable @{LogName="System"; ProviderName="Microsoft-Windows-Wininit"; Id=12} -MaxEvents 1 | Format-List TimeCreated, Id, Message

TimeCreated : 9-12-2026 12:04:11
Id          : 12
Message     : LSASS.exe was started as a protected process with level: 4.
```

## Veelvoorkomende fouten

- **Oude password filters of smartcard-DLL's worden geblokkeerd:** Wanneer een domeincontroller een niet-Microsoft-gesigneerde DLL in `Notification Packages` gebruikt (bijvoorbeeld een verouderd wachtwoordfilter), blokkeert PPL het laden hiervan met Event ID `3033` of `3063` in `Microsoft-Windows-CodeIntegrity/Operational`. Test daarom eerst op een test-DC.
- **Verkeerde verwachting bij `RunAsPPL = 1` en uitschakelen:** Met waarde `1` schrijft Windows een UEFI-variabele. Het verwijderen van de registerwaarde alleen is dan niet voldoende om LSA Protection uit te schakelen; op fysieke servers vereist dat een speciale uitschakelprocedure bij opstarten.
- **Vergeten te herstarten na wijziging:** Het proces `lsass.exe` wordt alleen tijdens het opstarten van Windows als PPL gestart. Zonder herstart blijft de wijziging inactief.
- **LSA Protection verwarren met Credential Guard:** `RunAsPPL` beschermt het procesgeheugen tegen directe toegang, terwijl Credential Guard (VBS) geheimen in een geïsoleerde virtualisatiecontainer plaatst. Beide vullen elkaar aan.

## Controle achteraf

Controleer na de herstart Event ID `12` van `Wininit` en verifieer dat er geen geblokkeerde LSA-plug-ins (Event ID `3033` of `3063`) in het `CodeIntegrity`-logboek staan.

```powershell safe
Get-WinEvent -FilterHashtable @{LogName="System"; ProviderName="Microsoft-Windows-Wininit"; Id=12} -MaxEvents 3 |
    Select-Object TimeCreated, Id, Message

Get-WinEvent -FilterHashtable @{LogName="Microsoft-Windows-CodeIntegrity/Operational"; Id=3033,3063} -MaxEvents 10 -ErrorAction SilentlyContinue |
    Select-Object TimeCreated, Id, Message
```

Controleer dat Event ID `12` expliciet meldt dat `LSASS.exe was started as a protected process with level: 4` en dat er geen kritieke DLL's door Code Integrity zijn geweigerd.
---
id: wsrv-pam-just-in-time-time-based-groups
title: Time-Based Group Membership (PAM-feature) in Active Directory inschakelen voor tijdelijke adminrechten
category: windows-server
subcategory: Active Directory
description: Schakel de Active Directory Privileged Access Management-feature in en ken tijdelijke groepslidmaatschappen met automatische vervaltijd (TTL) toe.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, Active Directory, PowerShell, PAM, Kerberos]
tags: [pam, jit, just-in-time, active directory, ttl, time-based group membership, domain admins, least privilege, kerberos, hardening]
wp: [B1-K2-W2, P2-K1-W2]
related: [windows-server-jea-rollen-beperkte-beheertaken, windows-laps-cmdlets-beheer, windows-server-hardening-checklist]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Permanente lidmaatschappen van bevoorrechte Active Directory-groepen zoals `Domain Admins` of `Server Operators` vergroten het aanvalsoppervlak aanzienlijk. Met de optionele Active Directory-feature **Privileged Access Management (PAM)** schakel je Time-Based Group Membership in, waarmee je beheerders uitsluitend voor een afgebakende periode (Just-in-Time) lid maakt van een groep.

Wanneer een gebruiker met een Time-To-Live (TTL) aan een groep wordt toegevoegd, beperkt de Kerberos Key Distribution Center (KDC) automatisch de levensduur van het Kerberos Ticket Granting Ticket (TGT) tot de kortste resterende TTL van de groepslidmaatschappen. Zodra de tijd verstrijkt, verwijdert Active Directory het lidmaatschap automatisch en zijn de verhoogde rechten direct verlopen. Het inschakelen van de PAM-feature vereist minimaal **Forest Functional Level Windows Server 2016** en is onomkeerbaar.

| Parameter / Cmdlet | Functie | Bereik | Aandachtspunt |
| --- | --- | --- | --- |
| `Get-ADForest` | Controleert het huidige Forest Functional Level | Forest | Moet minimaal `Windows2016Forest` zijn |
| `Get-ADOptionalFeature` | Toont status van optionele AD-features | Forest | Controleer `EnabledScopes` op PAM |
| `Enable-ADOptionalFeature` | Activeert de PAM-feature in het forest | Forest (onomkeerbaar) | Vereist Enterprise Admins-rechten |
| `Add-ADGroupMember -MemberTimeToLive` | Voegt lid toe met automatische vervaltijd | AD-groep | Gebruik `New-TimeSpan` voor de duur |

## Stappenplan

Controleer eerst het Forest Functional Level en of de `Privileged Access Management Feature` al is ingeschakeld.

```powershell safe
Import-Module ActiveDirectory
(Get-ADForest).ForestMode
Get-ADOptionalFeature -Filter 'Name -like "Privileged*"' | Select-Object Name, EnabledScopes, FeatureGUID
```

Schakel de PAM-feature in op forestniveau. Let op: deze actie is **onomkeerbaar** en vereist een account met Enterprise Admins-rechten.

```powershell danger admin
Enable-ADOptionalFeature -Identity 'Privileged Access Management Feature' `
    -Scope ForestOrConfigurationSet `
    -Target "contoso.local" `
    -Confirm:$true
```

Ken daarna een tijdelijk groepslidmaatschap toe met `-MemberTimeToLive`. In onderstaand voorbeeld krijgt het beheeraccount `j.devries-adm` voor exact 2 uur toegang tot de groep `Tier1-ServerAdmins`.

```powershell change admin
$duur = New-TimeSpan -Hours 2
Add-ADGroupMember -Identity "Tier1-ServerAdmins" `
    -Members "j.devries-adm" `
    -MemberTimeToLive $duur
```

## Voorbeeld

Onderstaande uitvoer op domeincontroller `SRV-DC01.contoso.local` toont de resterende TTL (in seconden) van het tijdelijke groepslidmaatschap met de parameter `-ShowMemberTimeToLive`.

```text output
PS C:\> Get-ADGroup -Identity "Tier1-ServerAdmins" -Property member -ShowMemberTimeToLive | Select-Object -ExpandProperty member
<TTL=7184,CN=Jan de Vries (Admin),OU=Admins,DC=contoso,DC=local>
```

## Veelvoorkomende fouten

- **Forest Functional Level is lager dan Windows Server 2016:** `Enable-ADOptionalFeature` faalt als het forest nog op `Windows2012R2Forest` staat. Verhoog eerst het domein- en forestniveau nadat alle oudere DC's zijn uitgefaseerd.
- **Gebruiker krijgt rechten niet direct door bestaand Kerberos-ticket:** Een actief ingelogde gebruiker moet opnieuw aanmelden of `klist purge` uitvoeren om een nieuw TGT met het tijdelijke groepslidmaatschap op te halen.
- **Vergeten van `-ShowMemberTimeToLive` bij controle:** Zonder deze switch toont `Get-ADGroup` alleen de gewone Distinguished Name en zie je niet hoeveel seconden het lidmaatschap nog geldig is.
- **Te lange TTL gekozen bij noodtoegang:** Een TTL van meerdere dagen ondermijnt het Just-in-Time-principe. Hanteer korte vensters (bijvoorbeeld 1 tot 4 uur) gekoppeld aan een wijzigingsnummer.

## Controle achteraf

Controleer dat de PAM-feature actief is in `EnabledScopes` en verifieer de actuele TTL van het toegewezen groepslidmaatschap.

```powershell safe
Get-ADOptionalFeature -Identity 'Privileged Access Management Feature' | Select-Object Name, EnabledScopes
Get-ADGroup -Identity "Tier1-ServerAdmins" -Property member -ShowMemberTimeToLive | Select-Object Name, member
```

Controleer in de uitvoer dat `EnabledScopes` de `Configuration`- en `Partitions`-paden van het forest bevat en dat `<TTL=...>` voor het tijdelijke lid aftelt richting nul.
---
id: wsrv-sysmon-installeren-configureren-server
title: Sysmon installeren en tunen op Windows Server voor uitgebreide proces- en netwerklogging
category: windows-server
subcategory: Monitoring & Logging
description: Installeer Sysinternals Sysmon met een getunede XML-configuratie op Windows Server en vergroot het gebeurtenislogboek voor diepgaande beveiligingsdetectie.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, Sysinternals, Sysmon, Event Log]
tags: [sysmon, sysinternals, logging, siem, eventlog, proceslogging, netwerklogging, security, monitoring, windows server]
wp: [P2-K1-W2, P2-K2-W2]
related: [windows-server-event-subscriptions-wec-wef, wsrv-defender-asr-regels-windows-server, wsrv-wdac-app-control-for-business-server, windows-server-hardening-checklist]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Standaard Windows Security-logboeken missen vaak cruciale context bij incidentonderzoek, zoals volledige command-line parameters met hashes, DNS-aanvragen per proces, uitgaande netwerkverbindingen en het aanmaken van verdachte bestanden. **Sysmon** (System Monitor uit Microsoft Sysinternals) draait als een lichte systeemservice en driver en schrijft deze telemetrie overzichtelijk weg naar `Microsoft-Windows-Sysmon/Operational`.

Zonder configuratiebestand logt Sysmon óf te weinig (standaard geen netwerk- of DNS-events) óf te veel ruis op drukke servers. Door een gerichte XML-configuratie te gebruiken en de maximale loggrootte te verhogen (bijvoorbeeld 512 MB), houd je de CPU- en schijfbelasting laag terwijl je waardevolle detectiedata vastlegt voor SIEM of Windows Event Forwarding (WEF).

| Sysmon Event ID | Gebeurtenis | Nut voor beveiliging | Tuning-aandachtspunt |
| --- | --- | --- | --- |
| `1` | Process Create | Volledige command-line, parent-proces en SHA256-hash | Sluit bekende ruisige monitoringscripts uit |
| `3` | Network Connection | Koppelt TCP/UDP-verkeer direct aan uitvoerend proces | Filter interne back-up- en replicatiepoorten |
| `11` | FileCreate | Detecteert droppen van scripts/executables in Temp/Startup | Alleen gerichte extensies en mappen loggen |
| `22` | DNSEvent | Koppelt DNS-queries aan het aanroepende proces | Sluit interne AD/WSUS-domeinen desgewenst uit |

## Stappenplan

Controleer eerst of Sysmon al op de server aanwezig is en maak een beveiligde map aan voor het uitvoerbare bestand (`Sysmon64.exe`) en de XML-configuratie.

```powershell safe
Get-Service -Name "Sysmon*" -ErrorAction SilentlyContinue
Test-Path "C:\Tools\Sysmon\Sysmon64.exe"
```

Maak een compacte, servergerichte `sysmonconfig.xml` aan (of gebruik een gecontroleerde community-baseline zoals SwiftOnSecurity/Olaf Hartong, aangepast voor jouw serverrollen) en installeer Sysmon64 als service.

```powershell change admin
$sysmonDir = "C:\Tools\Sysmon"
New-Item -Path $sysmonDir -ItemType Directory -Force | Out-Null

$configXml = @"
<Sysmon schemaversion="4.90">
  <HashAlgorithms>sha256</HashAlgorithms>
  <EventFiltering>
    <RuleGroup name="ProcessCreate" groupRelation="or">
      <ProcessCreate onmatch="exclude">
        <Image condition="is">C:\Windows\System32\conhost.exe</Image>
      </ProcessCreate>
    </RuleGroup>
    <RuleGroup name="NetworkConnect" groupRelation="or">
      <NetworkConnect onmatch="include">
        <Image condition="end with">powershell.exe</Image>
        <Image condition="end with">cmd.exe</Image>
        <Image condition="end with">certutil.exe</Image>
      </NetworkConnect>
    </RuleGroup>
    <RuleGroup name="DnsQuery" groupRelation="or">
      <DnsQuery onmatch="exclude">
        <QueryName condition="end with">.contoso.local</QueryName>
      </DnsQuery>
    </RuleGroup>
  </EventFiltering>
</Sysmon>
"@

$configPad = Join-Path $sysmonDir "sysmonconfig.xml"
Set-Content -Path $configPad -Value $configXml -Encoding UTF8

# Installeer Sysmon64 met configuratie (plaats Sysmon64.exe vooraf in C:\Tools\Sysmon)
& "$sysmonDir\Sysmon64.exe" -accepteula -i $configPad
```

Vergroot direct de maximale grootte van het Sysmon-gebeurtenislogboek naar 512 MB zodat belangrijke incidentgegevens niet binnen enkele uren worden overschreven.

```cmd admin
wevtutil sl Microsoft-Windows-Sysmon/Operational /ms:536870912
```

Om later een aangepaste configuratie zonder herinstallatie door te voeren, gebruik je de `-c`-parameter.

```cmd admin
C:\Tools\Sysmon\Sysmon64.exe -c C:\Tools\Sysmon\sysmonconfig.xml
```

## Voorbeeld

Onderstaande uitvoer op `SRV-FS01.contoso.local` toont de actieve Sysmon-configuratie en een geregistreerde processtart (Event ID `1`).

```text output
C:\> C:\Tools\Sysmon\Sysmon64.exe -c

System Monitor v15.15 - System activity monitor
Current configuration:
 - Service name:                  Sysmon64
 - Driver name:                   SysmonDrv
 - HashingAlgorithms:             SHA256
 - Network connection:            enabled
 - DNS lookup:                    enabled

PS C:\> Get-WinEvent -LogName "Microsoft-Windows-Sysmon/Operational" -MaxEvents 1 | Select-Object TimeCreated, Id, Message

TimeCreated         Id Message
-----------         -- -------
9-12-2026 13:18:04   1 Process Create:
                       RuleName: -
                       Image: C:\Windows\System32\whoami.exe
                       CommandLine: "C:\Windows\System32\whoami.exe" /groups
                       User: CONTOSO\beheerder
                       Hashes: SHA256=E3B0C44298FC1C149AFBF4C8996FB924...
```

## Veelvoorkomende fouten

- **Standaard loggrootte (64 MB) niet verhoogd:** Op drukke servers raakt 64 MB binnen korte tijd vol, waardoor forensische sporen verdwijnen voordat ze naar een SIEM of WEF-collector zijn doorgestuurd.
- **Ongefilterde `NetworkConnect` of `ImageLoad` (Event ID `7`) aanzetten:** Het loggen van alle DLL-ladingen of alle netwerkverbindingen op een SQL- of fileserver veroorzaakt hoge I/O en enorme logvolumes. Gebruik altijd specifieke `include`- of `exclude`-regels.
- **Schemaversie komt niet overeen met Sysmon-versie:** Als het XML-bestand een nieuwere `schemaversion` bevat dan de geïnstalleerde `Sysmon64.exe`, weigert Sysmon de configuratie te laden. Controleer de ondersteunde versie met `Sysmon64.exe -s`.
- **Vergeten toegangsrechten op de configuratiemap te beperken:** Bewaar `Sysmon64.exe` en `sysmonconfig.xml` in een map waar alleen `SYSTEM` en `Administrators` schrijfrechten hebben.

## Controle achteraf

Controleer dat de `Sysmon64`-service actief is, dat de maximale loggrootte is aangepast en dat gebeurtenissen daadwerkelijk binnenkomen.

```powershell safe
Get-Service -Name Sysmon64 | Select-Object Name, Status, StartType
Get-WinEvent -ListLog "Microsoft-Windows-Sysmon/Operational" | Select-Object LogName, IsEnabled, MaximumSizeInBytes, RecordCount
Get-WinEvent -LogName "Microsoft-Windows-Sysmon/Operational" -MaxEvents 5 | Select-Object TimeCreated, Id, LevelDisplayName
```

Verifieer dat `Status` op `Running` staat, `MaximumSizeInBytes` minimaal `536870912` bedraagt en dat `RecordCount` oploopt met actuele events.
---
id: wsrv-windows-security-baselines-lgpo
title: Microsoft Security Compliance Toolkit en LGPO.exe gebruiken voor server-hardening
category: windows-server
subcategory: Beveiliging
description: Pas officiële Microsoft Security Baselines toe op stand-alone en domeinservers met LGPO.exe en Group Policy, inclusief voorafgaande back-up en inspectie.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, LGPO, Group Policy, Security Baselines]
tags: [security baseline, lgpo, sct, hardening, gpo, compliance, registry.pol, group policy, windows server, cis]
wp: [B1-K2-W2, P2-K1-W1]
related: [windows-server-hardening-checklist, gpo-beheer-powershell, wsrv-smb-ntlm-restrictie-audit-gpo, wsrv-lsa-protection-runasppl-server]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Microsoft publiceert via de **Security Compliance Toolkit (SCT)** officiële, geteste Security Baselines voor Windows Server 2022 en Windows Server 2025. Deze pakketten bevatten kant-en-klare GPO-back-ups voor Member Servers en Domain Controllers met honderden aanbevolen beveiligingsinstellingen rond authenticatie, auditing, SMB, TLS en gebruikersrechten.

Voor domeinservers importeer je deze baselines gecontroleerd in nieuwe GPO's met `Import-GPO`. Voor werkgroup- of DMZ-servers zonder domeinlidmaatschap gebruik je `LGPO.exe` (Local Group Policy Object Utility) uit dezelfde toolkit om eerst een back-up van het huidige lokale beleid te maken, wijzigingen vooraf te inspecteren en de baseline reproduceerbaar toe te passen.

| Commando / Tool | Doel | Doelomgeving | Voordeel |
| --- | --- | --- | --- |
| `LGPO.exe /b <pad>` | Maakt back-up van huidig lokaal beleid | Stand-alone / DMZ-server | Snelle rollback bij applicatieproblemen |
| `LGPO.exe /parse /m <pol>` | Zet binair `registry.pol` om naar leesbare tekst | Alle servers | Audit van exacte instellingen vooraf |
| `LGPO.exe /g <gpo-pad>` | Past GPO-back-up toe op lokaal beleid | Stand-alone / DMZ-server | Consistente hardening zonder AD |
| `Import-GPO` | Importeert baseline in een domein-GPO | Active Directory-domein | Centrale uitrol en afwijkingenbeheer per OU |

## Stappenplan

Controleer eerst of het uitgepakte baselinepakket en `LGPO.exe` aanwezig zijn, en maak direct een back-up van het huidige lokale groepsbeleid voordat je iets wijzigt.

```powershell safe
Test-Path "C:\Baselines\LGPO\LGPO.exe"
Get-ChildItem -Path "C:\Baselines\WindowsServer2022\GPOs" -Directory | Select-Object Name
```

Maak een lokale back-up met `LGPO.exe /b` en inspecteer een `registry.pol`-bestand uit de Microsoft-baseline met `/parse` zodat je weet welke registerinstellingen worden aangepast.

```cmd admin
mkdir C:\Backups\LGPO-Voor-Baseline
C:\Baselines\LGPO\LGPO.exe /b C:\Backups\LGPO-Voor-Baseline

REM Inspecteer de computerinstellingen van een specifieke baseline-GPO
C:\Baselines\LGPO\LGPO.exe /parse /m "C:\Baselines\WindowsServer2022\GPOs\{11111111-2222-3333-4444-555555555555}\DomainSysvol\GPO\Machine\registry.pol" > C:\Temp\baseline-preview.txt
```

Pas de Member Server-baseline daarna toe op een stand-alone testserver met `LGPO.exe /g` en forceer een beleidsvernieuwing.

```cmd admin
C:\Baselines\LGPO\LGPO.exe /g "C:\Baselines\WindowsServer2022\GPOs\{11111111-2222-3333-4444-555555555555}"
gpupdate /force
```

Werk je in een Active Directory-domein, importeer de baseline dan liever als aparte GPO in plaats van lokaal toe te passen, zodat je uitzonderingen centraal kunt beheren.

```powershell change admin
Import-Module GroupPolicy
Import-GPO -BackupId "11111111-2222-3333-4444-555555555555" `
    -Path "C:\Baselines\WindowsServer2022\GPOs" `
    -TargetName "SEC-Baseline-WS2022-MemberServer" `
    -CreateIfNeeded
```

## Voorbeeld

Onderstaande uitvoer op `SRV-DMZ01` toont het maken van de back-up en het succesvol toepassen van de baseline met `LGPO.exe`.

```text output
C:\> C:\Baselines\LGPO\LGPO.exe /b C:\Backups\LGPO-Voor-Baseline
LGPO.exe v3.0 - Local Group Policy Object Utility

Backing up local policy to C:\Backups\LGPO-Voor-Baseline\{9A7C2E10-4D1B-4E2A-9B01-8F2D6C3E1122}
Backup completed successfully.

C:\> C:\Baselines\LGPO\LGPO.exe /g "C:\Baselines\WindowsServer2022\GPOs\{11111111-2222-3333-4444-555555555555}"
Apply policy from GPO backup: ...
Importing Machine registry.pol...
Importing security template GptTmpl.inf...
Importing audit.csv...
LGPO.exe completed successfully.
```

## Veelvoorkomende fouten

- **Baseline direct op `Default Domain Policy` importeren:** Pas nooit de standaard domein-GPO's aan met een volledige baseline. Maak altijd aparte, duidelijk benoemde GPO's en test ze eerst op een test-OU.
- **WinRM of RDP-toegang verliezen op DMZ-servers:** Sommige baselines beperken externe aanmelding, NTLM of oude TLS-versies. Controleer vooraf in `baseline-preview.txt` of jouw beheermethode (bijvoorbeeld RDP met NLA of WinRM over HTTPS) compatibel blijft.
- **Vergeten om een rollback-back-up te maken met `/b`:** Zonder voorafgaande `LGPO.exe /b`-back-up is het handmatig terugdraaien van tientallen lokale beveiligingsinstellingen foutgevoelig en tijdrovend.
- **Domain Controller-baseline toepassen op een Member Server:** Gebruik strikt de Member Server-GPO voor reguliere servers en de Domain Controller-GPO uitsluitend voor DC's; de gebruikersrechten (`User Rights Assignment`) verschillen aanzienlijk.

## Controle achteraf

Genereer een overzicht van het toegepaste beleid met `gpresult` en controleer het geavanceerde auditbeleid met `auditpol`.

```cmd safe
gpresult /r /scope computer
auditpol /get /category:*
```

Controleer in `gpresult` dat de verwachte lokale of domein-GPO zonder fouten is verwerkt en dat in `auditpol` kritieke categorieën zoals `Logon/Logoff` en `Account Management` op `Success and Failure` staan.
---
id: wsrv-openssh-server-windows-server
title: OpenSSH Server op Windows Server installeren, key-based auth instellen en PowerShell als default shell kiezen
category: windows-server
subcategory: Beheer & Remote Access
description: Installeer de ingebouwde OpenSSH Server op Windows Server, schakel sleutelgebaseerde authenticatie in met veilige ACL's en stel PowerShell in als standaardshell.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, OpenSSH, SSH, Firewall]
tags: [openssh, ssh, sshd, public key, authorized_keys, powershell, remote management, windows server, firewall, hardening]
wp: [B1-K2-W1, P2-K1-W1]
related: [windows-server-firewall-rolregels-beheernetwerk, windows-server-hardening-checklist, windows-server-jea-rollen-beperkte-beheertaken]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Windows Server 2022 en 2025 bevatten een officieel ondersteunde **OpenSSH Server** als Windows Capability. Hiermee beheer je Windows-servers veilig via SSH vanaf zowel Windows-, Linux- als macOS-beheerstations, en gebruik je dezelfde automatiseringstools (zoals Ansible of SSH-bastions) over je hele infrastructuur.

Voor een veilige productieconfiguratie zijn drie aanpassingen essentieel: het instellen van **PowerShell** als standaardshell (in plaats van `cmd.exe`), het afdwingen van **public-key authenticatie** terwijl wachtwoordauthenticatie wordt uitgeschakeld, en het correct configureren van het speciale bestand `C:\ProgramData\ssh\administrators_authorized_keys` voor accounts die lid zijn van de lokale groep `Administrators`.

| Onderdeel | Locatie / Waarde | Doel |
| --- | --- | --- |
| Windows Capability | `OpenSSH.Server~~~~0.0.1.0` | Installeert de `sshd`-service en firewallregel |
| Standaardshell | `HKLM:\SOFTWARE\OpenSSH` -> `DefaultShell` | Start direct PowerShell bij een SSH-sessie |
| Serverconfiguratie | `C:\ProgramData\ssh\sshd_config` | Schakelt `PubkeyAuthentication yes` en `PasswordAuthentication no` in |
| Admin-sleutelbestand | `C:\ProgramData\ssh\administrators_authorized_keys` | Verplichte locatie voor SSH-keys van lokale Administrators |

## Stappenplan

Controleer eerst of OpenSSH Server al beschikbaar of geïnstalleerd is en welke firewallregels aanwezig zijn.

```powershell safe
Get-WindowsCapability -Online | Where-Object Name -like "OpenSSH*" | Select-Object Name, State
Get-Service -Name sshd -ErrorAction SilentlyContinue
```

Installeer OpenSSH Server, start de service automatisch en stel Windows PowerShell in als standaardshell voor inkomende SSH-sessies.

```powershell change admin
Add-WindowsCapability -Online -Name OpenSSH.Server~~~~0.0.1.0

Start-Service -Name sshd
Set-Service -Name sshd -StartupType Automatic

New-ItemProperty -Path "HKLM:\SOFTWARE\OpenSSH" `
    -Name "DefaultShell" `
    -Value "C:\Windows\System32\WindowsPowerShell\v1.0\powershell.exe" `
    -PropertyType String `
    -Force
```

Voeg vervolgens de publieke SSH-sleutel van de beheerder toe aan `administrators_authorized_keys` en stel de vereiste strikte NTFS-rechten in (alleen `Administrators` en `SYSTEM`, zonder overerving). Pas daarna `sshd_config` aan om wachtwoordaanmelding uit te schakelen en herstart `sshd`.

```powershell change admin
$authKeys = "C:\ProgramData\ssh\administrators_authorized_keys"
$pubKey = "ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIPlaceholderVoorPubliekeSleutel beheerder@contoso.local"
Set-Content -Path $authKeys -Value $pubKey -Encoding Ascii

# Strikte NTFS-machtigingen afdwingen (verplicht voor sshd op Windows)
icacls.exe $authKeys /inheritance:r /grant "Administrators:F" /grant "SYSTEM:F"

# Wachtwoordauthenticatie uitschakelen in sshd_config en service herstarten
$sshdConfig = "C:\ProgramData\ssh\sshd_config"
(Get-Content $sshdConfig) `
    -replace '^\s*#?\s*PubkeyAuthentication\s+.*', 'PubkeyAuthentication yes' `
    -replace '^\s*#?\s*PasswordAuthentication\s+.*', 'PasswordAuthentication no' |
    Set-Content -Path $sshdConfig -Encoding UTF8

Restart-Service -Name sshd
```

## Voorbeeld

Onderstaande uitvoer toont de controle van de service, de firewallregel en de ACL op `administrators_authorized_keys` op `SRV-MGMT01.contoso.local`.

```text output
PS C:\> Get-Service sshd | Select-Object Name, Status, StartType

Name  Status StartType
----  ------ ---------
sshd Running Automatic

PS C:\> icacls.exe C:\ProgramData\ssh\administrators_authorized_keys
C:\ProgramData\ssh\administrators_authorized_keys BUILTIN\Administrators:(F)
                                                  NT AUTHORITY\SYSTEM:(F)

Successfully processed 1 files; Failed processing 0 files
```

## Veelvoorkomende fouten

- **Publieke sleutel in `%USERPROFILE%\.ssh\authorized_keys` gezet voor een Administrator:** Standaard bevat `sshd_config` onderaan het blok `Match Group administrators` dat verwijst naar `C:\ProgramData\ssh\administrators_authorized_keys`. Sleutels in de persoonlijke profielmap worden voor beheerders daarom genegeerd.
- **Te ruime NTFS-rechten op `administrators_authorized_keys`:** Als `Authenticated Users` of `Users` leesrechten behouden via overerving, weigert `sshd` de sleutel stilzwijgend. Verwijder altijd overerving met `/inheritance:r`.
- **UTF-8 met BOM in `administrators_authorized_keys`:** `Set-Content` zonder `-Encoding Ascii` kan een Byte Order Mark (BOM) schrijven waardoor OpenSSH de eerste sleutel niet herkent. Gebruik `-Encoding Ascii`.
- **Poort 22 open voor alle netwerken:** De standaard firewallregel `OpenSSH-Server-In-TCP` staat verkeer vanaf elk IP-adres toe. Beperk het bron-IP (`-RemoteAddress`) tot uitsluitend het beheernetwerk of bastionhost.

## Controle achteraf

Controleer dat de service draait, poort 22 luistert en de juiste instellingen actief zijn in `sshd_config` en het register.

```powershell safe
Get-Service -Name sshd
Get-NetTCPConnection -LocalPort 22 -State Listen | Select-Object LocalAddress, LocalPort, OwningProcess
Get-ItemProperty -Path "HKLM:\SOFTWARE\OpenSSH" -Name DefaultShell
Select-String -Path "C:\ProgramData\ssh\sshd_config" -Pattern "^(PubkeyAuthentication|PasswordAuthentication)"
```

Verifieer dat `sshd` op `Running` staat, `DefaultShell` verwijst naar `powershell.exe` en test een daadwerkelijke SSH-verbinding vanaf een beheerstation met `ssh -i <pad-naar-privatesleutel> beheerder@srv-mgmt01.contoso.local`.
---
id: wsrv-bitlocker-tpm-startup-pin-server
title: BitLocker OS-volume op fysieke Windows Server beveiligen met TPM en herstelsleutel in AD
category: windows-server
subcategory: Beveiliging
description: Versleutel het besturingssysteemvolume van een fysieke Windows Server met BitLocker, TPM (optioneel met opstart-PIN) en automatische opslag van de herstelsleutel in Active Directory.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, BitLocker, TPM, Active Directory]
tags: [bitlocker, tpm, encryptie, xts-aes, herstelsleutel, active directory, fysieke server, hardening, windows server, startup pin]
wp: [P2-K1-W1, P2-K2-W1]
related: [windows-server-bitlocker-datavolumes-autounlock, windows-server-bitlocker-netwerk-ontgrendeling-network-unlock, windows-server-hardening-checklist, gpo-beheer-powershell]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Fysieke servers op vestigingen of in gedeelde datacenters lopen risico op fysieke diefstal van schijven of offline manipulatie van het besturingssysteem. Met **BitLocker Drive Encryption** versleutel je het OS-volume (`C:`) met sterke XTS-AES-256-versleuteling, gekoppeld aan de Trusted Platform Module (TPM 2.0) van de server.

Voor onbeheerde herstarts in een datacenter is een `TpmProtector` praktisch, eventueel aangevuld met BitLocker Network Unlock. Op locaties zonder fysieke toegangscontrole (zoals een filiaalserver) kies je voor een extra opstart-PIN (`TpmAndPinProtector`, vereist een vooraf ingestelde GPO-optie). In alle gevallen voeg je een **Recovery Password** toe en sla je deze direct op in Active Directory via `Backup-BitLockerKeyProtector`, zodat herstel na een moederbord- of firmware-update altijd gewaarborgd blijft.

| Beschermingsoptie | Unattended reboot mogelijk | Beschermingsniveau | Vereiste vooraf |
| --- | --- | --- | --- |
| `TpmProtector` | Ja | Hoog (beschermt tegen schijfdiefstal) | Actieve TPM 2.0 in UEFI |
| `TpmAndPinProtector` | Nee (PIN nodig bij boot / BMC) | Zeer hoog (ook bij volledige serverdiefstal) | GPO: *Require additional authentication at startup* |
| `RecoveryPasswordProtector` | N.v.t. (noodherstel) | Herstelsleutel (48 cijfers) | Back-up in AD via `Backup-BitLockerKeyProtector` |

## Stappenplan

Controleer eerst of de TPM aanwezig en gereed is, en of de Windows-feature `BitLocker` al is geïnstalleerd.

```powershell safe
Get-Tpm | Select-Object TpmPresent, TpmReady, TpmEnabled, TpmActivated
Get-WindowsFeature -Name BitLocker | Select-Object Name, InstallState
```

Installeer de BitLocker-feature (hiervoor is een herstart vereist) als deze nog niet aanwezig is.

```powershell change admin
Install-WindowsFeature -Name BitLocker -IncludeAllSubFeature -IncludeManagementTools -Restart
```

Schakel na de herstart BitLocker in op `C:` met `XtsAes256` en een TPM-protector, voeg direct een herstelwachtwoord toe en sla de herstelsleutel op in Active Directory. Wil je een opstart-PIN gebruiken (nadat de bijbehorende GPO actief is), vervang dan `-TpmProtector` door `-TpmAndPinProtector -Pin (Read-Host "Voer BitLocker PIN in" -AsSecureString)`.

```powershell change admin
# Versleuteling starten op OS-volume met TPM
Enable-BitLocker -MountPoint "C:" `
    -EncryptionMethod XtsAes256 `
    -UsedSpaceOnly `
    -TpmProtector `
    -SkipHardwareTest

# Herstelsleutel (48-cijferig wachtwoord) toevoegen
Add-BitLockerKeyProtector -MountPoint "C:" -RecoveryPasswordProtector

# Herstelsleutel direct back-uppen naar Active Directory
$herstelProtector = (Get-BitLockerVolume -MountPoint "C:").KeyProtector |
    Where-Object KeyProtectorType -eq "RecoveryPassword"

Backup-BitLockerKeyProtector -MountPoint "C:" -KeyProtectorId $herstelProtector.KeyProtectorId
```

## Voorbeeld

Onderstaande uitvoer op fysieke server `SRV-BRANCH01.contoso.local` toont de actieve versleutelingsstatus en de gekoppelde key protectors.

```text output
PS C:\> Get-BitLockerVolume -MountPoint "C:" | Format-List MountPoint, VolumeStatus, EncryptionPercentage, EncryptionMethod, KeyProtector

MountPoint           : C:
VolumeStatus         : FullyEncrypted
EncryptionPercentage : 100
EncryptionMethod     : XtsAes256
KeyProtector         : {Tpm, RecoveryPassword}

PS C:\> manage-bde -protectors -get C:
Volume C: [OS]
All Key Protectors
    TPM:
      ID: {3C2F1A90-8E11-4F2B-9A01-7D4E55C12001}
      PCR Validation Profile: 7, 11
    Numerical Password:
      ID: {8B4A9E12-44C0-4A98-B102-99F012E34A77}
```

## Veelvoorkomende fouten

- **Herstelsleutel niet opgeslagen in Active Directory vóór firmware-update:** Een BIOS/UEFI- of TPM-firmware-update wijzigt de PCR-waarden, waardoor BitLocker bij herstart om de 48-cijferige herstelsleutel vraagt. Zet BitLocker tijdens firmware-updates tijdelijk op pauze met `Suspend-BitLocker -MountPoint "C:" -RebootCount 1`.
- **Vergeten dat `TpmAndPinProtector` zonder GPO faalt:** Zonder de GPO-instelling *Require additional authentication at startup* weigert Windows het toevoegen van een opstart-PIN naast de TPM.
- **Geen out-of-band console (iLO/iDRAC) bij opstart-PIN:** Als je een opstart-PIN gebruikt op een server zonder KVM/BMC-console, kan de server na Windows Updates niet op afstand worden ontgrendeld.
- **Onvoldoende AD-rechten voor het opslaan van herstelsleutels:** Het computerobject moet schrijfrechten hebben op het attribuut `msFVE-RecoveryInformation` in zijn eigen AD-container; controleer anders de AD-delegatie.

## Controle achteraf

Controleer de voortgang en voltooiing van de versleuteling en verifieer op een domeincontroller dat het `msFVE-RecoveryInformation`-object onder het computeraccount aanwezig is.

```powershell safe
Get-BitLockerVolume -MountPoint "C:" | Select-Object MountPoint, VolumeStatus, EncryptionPercentage, EncryptionMethod, ProtectionStatus
manage-bde -status C:
```

Controleer dat `VolumeStatus` op `FullyEncrypted` staat, `ProtectionStatus` gelijk is aan `On` en dat zowel `Tpm` (of `TpmPin`) als `RecoveryPassword` in het overzicht voorkomen.
