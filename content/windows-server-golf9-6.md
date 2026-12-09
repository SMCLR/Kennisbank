---
id: wsrv-adcs-ca-audit-logging-eventids
title: AD CS Certification Authority auditing inschakelen en certificaatuitgifte monitoren
category: windows-server
subcategory: PKI & AD CS
description: Schakel uitgebreide auditing in op een Active Directory Certificate Services CA en monitor certificaatuitgifte, weigeringen en configuratiewijzigingen via Security Event ID's.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, AD CS, PKI, Event Viewer]
tags: [ad cs, certification authority, auditing, event id, 4886, 4887, certutil, auditpol, pki, beveiliging]
wp: [B1-K2-W2, P2-K2-W2]
related: [adcs-enterprise-ca-concept-installatie, wsrv-adcs-esc1-template-hardening, wsrv-adcs-key-archival-recovery-agent, windows-server-hardening-checklist]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Certification Authority (CA) vormt het vertrouwensanker van een Windows-domein. Zonder expliciete auditing registreert Windows Server standaard geen details over aangevraagde, uitgegeven of ingetrokken certificaten en blijven wijzigingen aan CA-machtigingen of sjablonen onzichtbaar in het Security-logboek.

Om volledige zichtbaarheid te krijgen moet je twee lagen configureren: het Windows-auditbeleid voor de subcategorie *Certification Services* én het CA-specifieke `AuditFilter` in het register. Daarna kun je de relevante Event ID's centraal doorsturen naar een SIEM of gericht doorzoeken met PowerShell.

| Event ID | Betekenis | Relevante AuditFilter-categorie |
| --- | --- | --- |
| `4886` | Certificaataanvraag ontvangen door de CA | Issue and manage certificate requests |
| `4887` | Certificaataanvraag goedgekeurd en certificaat uitgegeven | Issue and manage certificate requests |
| `4888` | Certificaataanvraag geweigerd door de CA | Issue and manage certificate requests |
| `4882` | Beveiligingsmachtigingen van de CA gewijzigd | Change CA security settings |
| `4890` | Instellingen van certificaatbeheerders gewijzigd | Change CA configuration |
| `4899` | Certificaatsjabloon bijgewerkt op de CA | Change CA configuration |

De registerwaarde `CA\AuditFilter` is een bitmasker waarbij de waarde `127` (`0x7F`) alle zeven auditcategorieën van AD CS activeert, inclusief start/stop van de service, back-up/herstel en sleutelherstel.

## Stappenplan

Controleer eerst de huidige status van het Windows-auditbeleid voor Certification Services en de actuele waarde van `AuditFilter` op de CA-server.

```cmd safe
auditpol /get /subcategory:"Certification Services"
certutil -getreg CA\AuditFilter
```

Schakel vervolgens zowel Success- als Failure-auditing in op OS-niveau en stel het `AuditFilter` in op `127` zodat alle CA-gebeurtenissen worden gelogd. Herstart daarna de `CertSvc`-service om het nieuwe filter te activeren.

```powershell change admin
# Auditbeleid op OS-niveau inschakelen (lokaal; gebruik in productie bij voorkeur een GPO)
auditpol /set /subcategory:"Certification Services" /success:enable /failure:enable

# Alle 7 AD CS-auditcategorieën activeren (bitmask 127)
certutil -setreg CA\AuditFilter 127

# AD CS-service herstarten zodat het auditfilter direct actief wordt
Restart-Service -Name CertSvc
```

Raadpleeg daarna het Security-logboek met `Get-WinEvent` om recente certificaataanvragen, uitgiften en configuratiewijzigingen overzichtelijk uit te lezen.

```powershell safe
$events = Get-WinEvent -FilterHashtable @{
    LogName   = 'Security'
    Id        = 4886, 4887, 4888, 4882, 4890, 4899
    StartTime = (Get-Date).AddDays(-7)
} -ErrorAction SilentlyContinue

$events | Select-Object TimeCreated, Id, @{Name='Samenvatting';Expression={($_.Message -split "`r?`n")[0]}} |
    Format-Table -AutoSize
```

## Voorbeeld

Onderstaande uitvoer laat het controleren van `AuditFilter` en het uitlezen van recente certificaatuitgifte op `SRV-CA01.contoso.local` zien.

```text output
PS C:\> certutil -getreg CA\AuditFilter
HKEY_LOCAL_MACHINE\SYSTEM\CurrentControlSet\Services\CertSvc\Configuration\Contoso-Issuing-CA\AuditFilter:

  AuditFilter REG_DWORD = 7f (127)
    AUDIT_FILTER_STARTSTOP -- 1
    AUDIT_FILTER_BACKUPRESTORE -- 2
    AUDIT_FILTER_CERTIFICATEOPERATION -- 4
    AUDIT_FILTER_REVOCATION -- 8
    AUDIT_FILTER_SECURITY -- 10 (16)
    AUDIT_FILTER_KEYARCHIVAL -- 20 (32)
    AUDIT_FILTER_CONFIG -- 40 (64)
CertUtil: -getreg command completed successfully.

TimeCreated          Id Samenvatting
-----------          -- ------------
09-12-2026 14:12:04 4886 Certificate Services received a certificate request.
09-12-2026 14:12:04 4887 Certificate Services approved a certificate request and issued a certificate.
09-12-2026 14:18:31 4888 Certificate Services denied a certificate request.
```

## Veelvoorkomende fouten

- **Auditbeleid wordt overschreven door GPO:** Wanneer je `auditpol /set` lokaal uitvoert maar het domein Advanced Audit Policy via Group Policy afdwingt, verdwijnt de lokale instelling bij de eerstvolgende GPO-vernieuwing. Configureer *Audit Certification Services* daarom in de CA-specifieke GPO onder *Computer Configuration > Policies > Windows Settings > Security Settings > Advanced Audit Policy Configuration > Object Access*.
- **`CertSvc` niet herstart na `certutil -setreg`:** De waarde in het register is dan wel aangepast, maar de draaiende CA-service past het nieuwe `AuditFilter` pas toe na een herstart van `CertSvc`.
- **Te klein Security-eventlogboek:** Bij intensieve auto-enrollment kan het standaard Security-logboek van 20 MB binnen enkele uren overschreven worden. Vergroot het logboek naar minimaal 512 MB en stuur events door via Windows Event Forwarding (WEF) of een SIEM-agent.
- **Taalafhankelijke subcategorienaam bij `auditpol`:** Op niet-Engelstalige Windows-installaties kan de naam van de subcategorie afwijken; gebruik dan de GUID `{0CCE9221-69AE-11D9-BED3-505054503030}` in plaats van de tekstnaam.

## Controle achteraf

Verifieer dat de `CertSvc`-service draait, het `AuditFilter` op `127` staat en dat `Certification Services` zowel Success als Failure logt.

```powershell safe
Get-Service -Name CertSvc | Select-Object Name, Status, StartType
auditpol /get /subcategory:"{0CCE9221-69AE-11D9-BED3-505054503030}"
certutil -getreg CA\AuditFilter
```

Controleer in de uitvoer dat `Status` gelijk is aan `Running`, dat `Inclusion Setting` op `Success and Failure` staat en dat `AuditFilter` de waarde `7f (127)` toont.
---
id: wsrv-adcs-key-archival-recovery-agent
title: AD CS Key Archival en Key Recovery Agent (KRA) inrichten voor versleutelingscertificaten
category: windows-server
subcategory: PKI & AD CS
description: Richt Key Archival en een Key Recovery Agent in op een Enterprise CA zodat versleutelingssleutels veilig kunnen worden gearchiveerd en hersteld.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, AD CS, PKI, EFS]
tags: [ad cs, key archival, kra, key recovery agent, certutil, pki, efs, s/mime, versleuteling, herstel]
wp: [B1-K2-W1, P2-K1-W2]
related: [adcs-enterprise-ca-concept-installatie, adcs-certificaatsjablonen-autoenrollment, windows-server-adcs-backup-restore-ca-database, wsrv-adcs-ca-audit-logging-eventids]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer gebruikers bestanden versleutelen met Encrypting File System (EFS) of e-mail beveiligen met S/MIME, leidt het verlies van een gebruikersprofiel of apparaat direct tot permanent gegevensverlies als de privésleutel nergens is opgeslagen. Met AD CS Key Archival slaat de Enterprise CA de privésleutel van versleutelingscertificaten versleuteld op in de CA-database.

Om misbruik te voorkomen kan de CA een gearchiveerde sleutel nooit zelfstandig ontsleutelen. Daarvoor is een aparte Key Recovery Agent (KRA) nodig met een eigen KRA-certificaat. Voor een herstelactie haalt een CA-beheerder de versleutelde sleutelblob op uit de database en ontsleutelt de KRA deze vervolgens naar een beveiligd PFX-bestand (scheiding van taken).

| Onderdeel | Rol in Key Archival | Vereiste machtiging of instelling |
| --- | --- | --- |
| Key Recovery Agent-sjabloon | Geeft het KRA-certificaat uit aan de aangewezen agent | CA Certificate Manager Approval vereist |
| `KRACertCount` op de CA | Bepaalt met hoeveel KRA-certificaten sleutels worden versleuteld | Minimaal `1` (aanbevolen `2` voor redundantie) |
| Gebruikerssjabloon (EFS/S/MIME) | Dwingt sleutelarchivering af bij aanvraag | Optie *Archive subject's encryption private key* |
| `certutil -getkey` / `-recoverkey` | Haalt sleutelblob op en herstelt PFX-bestand | Gescheiden uit te voeren door CA-admin en KRA |

Configureer Key Archival uitsluitend voor versleutelingscertificaten (zoals EFS en S/MIME), nooit voor authenticatie- of handtekeningcertificaten, omdat bij handtekeningen onweerlegbaarheid (non-repudiation) vereist blijft.

## Stappenplan

Controleer eerst de huidige KRA-configuratie op de Enterprise CA en kijk of het sjabloon `KeyRecoveryAgent` gepubliceerd is.

```powershell safe
certutil -getreg CA\KRACertCount
certutil -getreg CA\KRAFlags
Get-CATemplate | Where-Object { $_.Name -like "*Recovery*" -or $_.Name -like "*User*" }
```

Publiceer het `KeyRecoveryAgent`-sjabloon indien nodig en laat het aangewezen KRA-account via de Certificates MMC een KRA-certificaat aanvragen. Keur de wachtende aanvraag vervolgens goed in de CA-console of via `certutil -resubmit <RequestID>`.

Voeg daarna het uitgegeven KRA-certificaat toe onder *CA Properties > Recovery Agents* in `certsrv.msc` (selecteer *Archive the key* en stel het aantal agents in) of controleer en verhoog het aantal vereiste KRA-certificaten en herstart `CertSvc`.

```powershell change admin
# Aantal KRA-certificaten instellen waarmee nieuwe privésleutels worden versleuteld
certutil -setreg CA\KRACertCount 1

# CA-service herstarten zodat Key Archival actief wordt
Restart-Service -Name CertSvc
```

Wanneer een gebruiker later zijn privésleutel verliest, exporteert de CA-beheerder eerst de versleutelde sleutelblob op basis van het serienummer van het certificaat. Daarna ontsleutelt de Key Recovery Agent de blob op een werkstation waarop het KRA-certificaat met privésleutel aanwezig is.

```cmd change admin
rem Stap 1 (door CA-beheerder op de CA): versleutelde sleutelblob ophalen
certutil -getkey 610000001a4b8c9d000000001a C:\Recovery\jansen-key.blob

rem Stap 2 (door KRA-account met KRA-certificaat): blob herstellen naar PFX
certutil -recoverkey C:\Recovery\jansen-key.blob C:\Recovery\jansen-hersteld.pfx
```

Bij `certutil -recoverkey` vraagt Windows interactief om een sterk wachtwoord voor het PFX-bestand; sla wachtwoorden nooit in leesbare scripts op.

## Voorbeeld

Onderstaande uitvoer toont de verificatie van het geregistreerde KRA-certificaat en het ophalen van een gearchiveerde sleutelblob op `SRV-CA01.contoso.local`.

```text output
PS C:\> certutil -getreg CA\KRACertCount
HKEY_LOCAL_MACHINE\SYSTEM\CurrentControlSet\Services\CertSvc\Configuration\Contoso-Issuing-CA\KRACertCount:

  KRACertCount REG_DWORD = 1
CertUtil: -getreg command completed successfully.

C:\> certutil -getkey 610000001a4b8c9d000000001a C:\Recovery\jansen-key.blob
Recovered key for:
  RequestId: 412
  SerialNumber: 610000001a4b8c9d000000001a
  Subject: CN=Jan Jansen, OU=Gebruikers, DC=contoso, DC=local
  Archived Key: C:\Recovery\jansen-key.blob
CertUtil: -getkey command completed successfully.
```

## Veelvoorkomende fouten

- **KRA-certificaat heeft status `Not loaded` of `Invalid`:** De CA controleert de geldigheid en intrekkingsstatus (CRL/OCSP) van elk KRA-certificaat bij het starten van `CertSvc`. Zorg dat het CRL-distributiepunt bereikbaar is en het KRA-certificaat niet verlopen is.
- **Sleutel wordt niet gearchiveerd bij certificaataanvraag:** In het gedupliceerde gebruikerssjabloon is onder *Request Handling* de optie *Archive subject's encryption private key* niet aangevinkt, of de sleutel is niet geschikt voor versleuteling (*Encryption* als doel).
- **Verlopen KRA-certificaat maakt oudere sleutels niet onherstelbaar, maar blokkeert nieuwe archivering:** Vervang een bijna verlopen KRA-certificaat tijdig door een nieuw KRA-certificaat toe te voegen, maar bewaar de oude KRA-privésleutel offline in een kluis om eerder gearchiveerde sleutels te kunnen blijven herstellen.
- **Zelfde persoon bezit zowel CA-admin als KRA-sleutel:** Dit doorbreekt functiescheiding. Wijs minimaal twee afzonderlijke KRA-accounts aan met `KRACertCount = 2` en sla de KRA-certificaten op aparte smartcards of HSM-modules op.

## Controle achteraf

Controleer op de CA of `CertSvc` zonder fouten draait, of de KRA-certificaten geladen zijn en of nieuwe uitgiften in de CA-database een gearchiveerde sleutel bevatten.

```powershell safe
certutil -getreg CA\KRACertCount
certutil -getreg CA\KRACertHashList
certutil -view -restrict "ArchivedKey=1" -out "RequestID,RequesterName,SerialNumber,NotAfter"
```

Controleer in de uitvoer dat `KRACertHashList` de verwachte SHA-1-vingerafdruk van het KRA-certificaat toont en dat recent aangevraagde versleutelingscertificaten verschijnen in de `certutil -view`-lijst met `ArchivedKey=1`.
---
id: wsrv-adcs-esc1-template-hardening
title: AD CS certificaatsjablonen auditen en uitharden tegen misconfiguraties (ESC1/ESC8)
category: windows-server
subcategory: PKI & AD CS
description: Spoor kwetsbare AD CS-certificaatsjablonen (ESC1) en onbeveiligde HTTP Web Enrollment (ESC8) op met PowerShell en hard de PKI-omgeving uit.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, AD CS, Active Directory, IIS]
tags: [ad cs, esc1, esc8, certificaatsjablonen, pki hardening, active directory, web enrollment, epa, privilege escalation]
wp: [P2-K1-W2, P2-K2-W2]
related: [adcs-certificaatsjablonen-autoenrollment, windows-server-adcs-web-enrollment-ndces-risicos, wsrv-adcs-ca-audit-logging-eventids, windows-server-hardening-checklist]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Misgeconfigureerde Active Directory Certificate Services (AD CS)-omgevingen behoren tot de meest misbruikte aanvalspaden naar Domain Admin. Bij een **ESC1**-kwetsbaarheid staat een gepubliceerd sjabloon toe dat een reguliere gebruiker (zoals *Domain Users*) zelf een Subject Alternative Name (SAN) opgeeft, terwijl het certificaat geldig is voor Client Authentication zonder manager-goedkeuring. Een aanvaller kan daarmee een certificaat op naam van een Domain Admin aanvragen.

Bij **ESC8** misbruikt een aanvaller NTLM-relaying tegen een HTTP-eindpunt van AD CS, zoals de rol *Certification Authority Web Enrollment* (`/certsrv`), wanneer HTTPS of Extended Protection for Authentication (EPA) ontbreekt. Met gerichte PowerShell-audits spoor je beide risico's snel op en schakel je onnodige sjablonen of webrollen direct uit.

| Risico | Oorzaak in AD CS | Directe mitigatie |
| --- | --- | --- |
| ESC1 | `CT_FLAG_ENROLLEE_SUPPLIES_SUBJECT` (`0x1`) + Client Auth EKU + lage enroll-rechten + geen approval | SAN-opgave uitschakelen, Manager Approval inschakelen of enroll-rechten beperken |
| ESC8 | AD CS Web Enrollment via HTTP of IIS zonder HTTPS en EPA | Ongebruikte Web Enrollment verwijderen of HTTPS + EPA (`Accept`/`Required`) afdwingen |
| Vergeten sjablonen | Oude testsjablonen blijven gepubliceerd op de CA | Ongebruikte sjablonen intrekken met `Remove-CATemplate` |

Gebruik de onderstaande controle periodiek als onderdeel van je Active Directory-beveiligingsaudit, zeker na het toevoegen van nieuwe sjablonen of PKI-diensten.

## Stappenplan

Inventariseer eerst via Active Directory alle certificaatsjablonen waarbij de aanvrager zelf een subjectnaam of SAN mag invullen (`msPKI-Certificate-Name-Flag` met bit `0x1`) en die Client Authentication of Smart Card Logon toestaan.

```powershell safe
Import-Module ActiveDirectory

$configNC = (Get-ADRootDSE).configurationNamingContext
$templateDN = "CN=Certificate Templates,CN=Public Key Services,CN=Services,$configNC"

$authEkus = @(
    "1.3.6.1.5.5.7.3.2",       # Client Authentication
    "1.3.6.1.4.1.311.20.2.2",  # Smart Card Logon
    "2.5.29.37.0"              # Any Purpose
)

Get-ADObject -SearchBase $templateDN -Filter 'objectClass -eq "pKICertificateTemplate"' `
    -Properties DisplayName, "msPKI-Certificate-Name-Flag", "msPKI-Enrollment-Flag", pKIExtendedKeyUsage |
    Where-Object {
        ($_."msPKI-Certificate-Name-Flag" -band 1) -and
        (-not ($_."msPKI-Enrollment-Flag" -band 2)) -and
        ($_.pKIExtendedKeyUsage | Where-Object { $authEkus -contains $_ })
    } | Select-Object Name, DisplayName, "msPKI-Certificate-Name-Flag", "msPKI-Enrollment-Flag"
```

Controleer op de CA zelf welke sjablonen daadwerkelijk gepubliceerd zijn en of de rol `ADCS-Web-Enrollment` is geïnstalleerd.

```powershell safe
Get-CATemplate | Select-Object Name, Oid
Get-WindowsFeature -Name ADCS-Web-Enrollment, ADCS-Device-Enrollment | Select-Object Name, InstallState
```

Verwijder een kwetsbaar of ongebruikt sjabloon direct van de CA-publicatielijst zodat niemand er nog certificaten mee kan aanvragen. Verwijder `ADCS-Web-Enrollment` als de webportal niet strikt noodzakelijk is, of dwing EPA af op IIS.

```powershell change admin
# Kwetsbaar sjabloon direct van de CA halen (object blijft bewaard in AD voor aanpassing)
Remove-CATemplate -Name "Custom-WebAndClientAuth" -Force

# Optioneel: ongebruikte Web Enrollment-rol verwijderen tegen ESC8
Uninstall-WindowsFeature -Name ADCS-Web-Enrollment

# Alternatief als Web Enrollment vereist is: EPA inschakelen op /certsrv (met HTTPS-binding)
Import-Module WebAdministration
Set-WebConfigurationProperty -Filter "/system.webServer/security/authentication/windowsAuthentication/extendedProtection" `
    -PSPath "IIS:\Sites\Default Web Site\CertSrv" -Name "tokenChecking" -Value "Require"
```

## Voorbeeld

Onderstaande uitvoer toont een audit op `SRV-CA01.contoso.local` waarbij één ESC1-risicosjabloon wordt gevonden en vervolgens van de CA wordt gehaald.

```text output
Name                    DisplayName                msPKI-Certificate-Name-Flag msPKI-Enrollment-Flag
----                    -----------                --------------------------- ---------------------
Custom-WebAndClientAuth Custom Web and Client Auth                           1                     0

PS C:\> Remove-CATemplate -Name "Custom-WebAndClientAuth" -Force
PS C:\> Get-WindowsFeature -Name ADCS-Web-Enrollment

Display Name                                            Name                       Install State
------------                                            ----                       -------------
[ ] Certification Authority Web Enrollment              ADCS-Web-Enrollment            Available
```

## Veelvoorkomende fouten

- **Alleen het AD-sjabloon bekijken zonder CA-publicatie te controleren:** Een sjabloon in Active Directory is pas direct misbruikbaar als het ook op een actieve Enterprise CA is gepubliceerd. Vergelijk de AD-lijst daarom altijd met `Get-CATemplate`.
- **Vergeten van de ACL's op het sjabloon:** Ook als *Domain Users* geen Enroll-rechten hebben, kunnen *Authenticated Users* of *Domain Computers* nog wel rechten hebben. Controleer de beveiligingstab van elk verdacht sjabloon in `certtmpl.msc`.
- **HTTP-binding laten staan na het toevoegen van HTTPS op IIS:** Als poort 80 nog actief blijft op *Default Web Site* zonder HTTPS-vereiste (`Require SSL`), blijft NTLM-relaying tegen `/certsrv` mogelijk. Schakel *Require SSL* in op de virtuele map `CertSrv` en verwijder ongebruikte HTTP-bindings.
- **Verbreken van legitieme webserver-aanvragen:** Verwijder een sjabloon niet blindelings als webservers het gebruiken; pas het sjabloon aan zodat *Client Authentication* uit de EKU wordt verwijderd (alleen *Server Authentication* blijft over) en publiceer het daarna opnieuw.

## Controle achteraf

Draai de AD-controle nogmaals en verifieer op de CA dat het kwetsbare sjabloon niet langer gepubliceerd is en dat Web Enrollment ofwel verwijderd is, ofwel beveiligd met EPA.

```powershell safe
Get-CATemplate | Where-Object { $_.Name -eq "Custom-WebAndClientAuth" }
Get-WindowsFeature -Name ADCS-Web-Enrollment | Select-Object Name, InstallState
```

Controleer in de uitvoer dat `Get-CATemplate` geen resultaat meer teruggeeft voor het verwijderde sjabloon en dat `ADCS-Web-Enrollment` de status `Available` heeft (of dat `tokenChecking` op `Require` staat wanneer de rol actief blijft).
---
id: wsrv-credential-guard-vbs-server
title: Virtualization-Based Security (VBS) en Credential Guard inschakelen op Windows Server
category: windows-server
subcategory: Beveiliging
description: Activeer Virtualization-Based Security en Windows Defender Credential Guard op Windows Server om LSASS-geheimen te isoleren tegen credential theft.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, VBS, Credential Guard, Hyper-V]
tags: [credential guard, vbs, virtualization-based security, lsass, device guard, uefi, secure boot, hardening, beveiliging]
wp: [P2-K1-W2, P2-K2-W2]
related: [windows-server-hardening-checklist, wsrv-tls-schannel-protocollen-hardening, wsrv-hotpatching-windows-server-2025, wsrv-adcs-esc1-template-hardening]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Aanvallers met lokale administratorrechten proberen vaak het geheugen van het `lsass.exe`-proces uit te lezen om NTLM-hashes en Kerberos TGT's buit te maken (Pass-the-Hash en Pass-the-Ticket). Virtualization-Based Security (VBS) creëert met behulp van de Hyper-V-hypervisor een geïsoleerde, door hardware beschermde geheugenomgeving (Virtual Trust Level 1).

Windows Defender Credential Guard draait binnen deze VBS-omgeving en verplaatst gevoelige aanmeldgegevens uit het reguliere LSASS-proces naar een geïsoleerd proces (`LsaIso.exe`). Zelfs een gecompromitteerde kernel of lokale beheerder kan deze geheimen niet meer rechtstreeks uit het geheugen dumpen.

| Vereiste / Instelling | Waarde | Betekenis |
| --- | --- | --- |
| Firmware & Secure Boot | UEFI 2.3.1+ met Secure Boot ingeschakeld | Verplicht voor betrouwbare VBS-initialisatie |
| CPU-virtualisatie | Intel VT-x / AMD-V + SLAT (EPT/RVI) | Vereist voor de Windows-hypervisor |
| `EnableVirtualizationBasedSecurity` | `1` | Schakelt VBS in op de server |
| `LsaCfgFlags` | `1` (UEFI lock) of `2` (zonder lock) | Schakelt Credential Guard in (`2` is makkelijker op afstand uit te schakelen) |

Op virtuele machines (zoals Hyper-V Gen 2 of VMware vSphere) moet naast Secure Boot ook vTPM en nested/VBS-ondersteuning in de VM-configuratie ingeschakeld zijn.

## Stappenplan

Controleer eerst of de server voldoet aan de hardwarevereisten (UEFI Secure Boot, TPM) en wat de huidige VBS- en Credential Guard-status is.

```powershell safe
Confirm-SecureBootUEFI
Get-Tpm | Select-Object TpmPresent, TpmReady, TpmEnabled
Get-CimInstance -ClassName Win32_DeviceGuard -Namespace root\Microsoft\Windows\DeviceGuard |
    Select-Object VirtualizationBasedSecurityStatus, SecurityServicesConfigured, SecurityServicesRunning
```

Installeer indien nodig de functie `IsolatedUserMode` (die de benodigde VBS-componenten activeert) en stel de registersleutels voor VBS en Credential Guard in. Kies `LsaCfgFlags = 2` (Enabled without UEFI lock) als je de instelling later zonder fysieke consoletoegang wilt kunnen terugdraaien.

```powershell change admin
# VBS-functie inschakelen (vereist herstart)
Enable-WindowsOptionalFeature -Online -FeatureName IsolatedUserMode -NoRestart

# Registerpaden voorstellen en VBS activeren
$dgPath = "HKLM:\SYSTEM\CurrentControlSet\Control\DeviceGuard"
New-Item -Path $dgPath -Force | Out-Null
New-ItemProperty -Path $dgPath -Name "EnableVirtualizationBasedSecurity" -Value 1 -PropertyType DWord -Force | Out-Null
# 1 = Secure Boot, 3 = Secure Boot + DMA Protection
New-ItemProperty -Path $dgPath -Name "RequirePlatformSecurityFeatures" -Value 1 -PropertyType DWord -Force | Out-Null

# Credential Guard inschakelen zonder UEFI-lock (2); gebruik 1 voor UEFI-lock
$lsaPath = "HKLM:\SYSTEM\CurrentControlSet\Control\Lsa"
New-ItemProperty -Path $lsaPath -Name "LsaCfgFlags" -Value 2 -PropertyType DWord -Force | Out-Null
```

Herstart de server in een gepland onderhoudsvenster om VBS en Credential Guard actief te maken.

```powershell danger admin
Restart-Computer -Confirm
```

## Voorbeeld

Onderstaande uitvoer laat de verificatie zien op een herstarte server `SRV-APP01.contoso.local` waarop VBS en Credential Guard succesvol draaien.

```text output
PS C:\> Get-CimInstance -ClassName Win32_DeviceGuard -Namespace root\Microsoft\Windows\DeviceGuard |
>>     Select-Object VirtualizationBasedSecurityStatus, SecurityServicesConfigured, SecurityServicesRunning

VirtualizationBasedSecurityStatus : 2
SecurityServicesConfigured        : {1}
SecurityServicesRunning           : {1}

PS C:\> Get-Process -Name LsaIso | Select-Object Name, Id, SessionId

Name   Id SessionId
----   -- ---------
LsaIso 712        0
```

De waarde `VirtualizationBasedSecurityStatus = 2` betekent dat VBS actief draait; waarde `1` in `SecurityServicesRunning` staat voor Credential Guard.

## Veelvoorkomende fouten

- **Verouderde protocollen breken na inschakelen:** Credential Guard blokkeert NTLMv1, MS-CHAPv2, Digest en Kerberos unconstrained delegation. Inventariseer legacy-applicaties vooraf en migreer ze naar NTLMv2 of Kerberos.
- **`VirtualizationBasedSecurityStatus` blijft op `1` (ingeschakeld, niet actief):** Meestal ontbreekt een hypervisor-onderdeel, staat Secure Boot uit of blokkeert een incompatibele stuurprogrammahandtekening de start van VBS. Controleer het logboek `Microsoft-Windows-DeviceGuard/Operational`.
- **Onverwachte UEFI-lock bij `LsaCfgFlags = 1`:** Met UEFI-lock kun je Credential Guard niet meer alleen via het register of GPO uitschakelen; je moet dan fysiek of via een out-of-band console (iDRAC/iLO) bij het herstarten de UEFI-bevestiging accepteren.
- **Vergeten Hyper-V VM-instellingen:** Op een Hyper-V Generation 2-VM werkt VBS pas wanneer *Enable Trusted Platform Module* en *Enable Secure Boot* aanstaan en (op oudere hosts) de VM-versie VBS ondersteunt.

## Controle achteraf

Controleer na de herstart via WMI/CIM, de actieve processen en het DeviceGuard-eventlogboek of Credential Guard zonder fouten werkt.

```powershell safe
Get-CimInstance -ClassName Win32_DeviceGuard -Namespace root\Microsoft\Windows\DeviceGuard |
    Select-Object VirtualizationBasedSecurityStatus, SecurityServicesConfigured, SecurityServicesRunning, AvailableSecurityProperties

Get-WinEvent -LogName "Microsoft-Windows-DeviceGuard/Operational" -MaxEvents 5 |
    Select-Object TimeCreated, Id, Message
```

Controleer in de uitvoer dat `VirtualizationBasedSecurityStatus` gelijk is aan `2`, dat `1` voorkomt in `SecurityServicesRunning` en dat er geen foutmeldingen in het `DeviceGuard/Operational`-logboek staan.
---
id: wsrv-tls-schannel-protocollen-hardening
title: Schannel TLS 1.0/1.1 en zwakke ciphers uitschakelen op Windows Server
category: windows-server
subcategory: Beveiliging
description: Schakel verouderde TLS 1.0/1.1-protocollen en zwakke cipher suites uit in Windows Schannel om versleutelde serververbindingen uit te harden.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, Schannel, TLS, IIS]
tags: [tls, schannel, tls 1.2, tls 1.3, cipher suites, hardening, beveiliging, ssl, register, windows server]
wp: [P2-K1-W2, P2-K2-W2]
related: [windows-server-hardening-checklist, wsrv-credential-guard-vbs-server, wsrv-adcs-esc1-template-hardening, wsrv-adcs-ca-audit-logging-eventids]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Windows Server gebruikt de Security Support Provider **Schannel** voor alle ingebouwde TLS/SSL-verbindingen, waaronder IIS, LDAPS, WinRM over HTTPS, RDP en SQL Server. Hoewel Windows Server 2022 en 2025 standaard TLS 1.2 en TLS 1.3 ondersteunen, kunnen oudere protocollen zoals TLS 1.0 en TLS 1.1 of zwakke cipher suites (zoals 3DES en RC4) nog beschikbaar blijven voor achterwaartse compatibiliteit.

Voor moderne beveiligingsstandaarden (zoals BIO, NCSC-richtlijnen en PCI-DSS) moeten verouderde protocollen en zwakke ciphers expliciet worden uitgeschakeld. Door zowel de Schannel-registerwaarden als de toegestane TLS-cipher suites gestructureerd te beheren, voorkom je downgrade-aanvallen zonder legitieme TLS 1.2/1.3-verkeer te verstoren.

| Protocol / Onderdeel | Registerpad onder `SCHANNEL\Protocols` | Aanbevolen waarden (`Server` en `Client`) |
| --- | --- | --- |
| SSL 2.0 / SSL 3.0 | `SSL 2.0`, `SSL 3.0` | `Enabled = 0`, `DisabledByDefault = 1` |
| TLS 1.0 | `TLS 1.0` | `Enabled = 0`, `DisabledByDefault = 1` |
| TLS 1.1 | `TLS 1.1` | `Enabled = 0`, `DisabledByDefault = 1` |
| TLS 1.2 | `TLS 1.2` | `Enabled = 1`, `DisabledByDefault = 0` |
| TLS 1.3 | `TLS 1.3` | Standaard actief op WS 2022/2025 (laat standaard of expliciet `Enabled = 1`) |

Test wijzigingen altijd eerst op een acceptatieserver, omdat verouderde .NET Framework-applicaties of legacy-apparatuur (zoals oude printers of SQL-clients) mogelijk nog TLS 1.0 proberen te gebruiken.

## Stappenplan

Controleer eerst welke Schannel-protocolinstellingen al in het register staan en welke TLS-cipher suites momenteel actief zijn.

```powershell safe
Get-ChildItem -Path "HKLM:\SYSTEM\CurrentControlSet\Control\SecurityProviders\SCHANNEL\Protocols" -Recurse -ErrorAction SilentlyContinue
Get-TlsCipherSuite | Select-Object Name, Protocols | Format-Table -AutoSize
```

Schakel daarna TLS 1.0 en TLS 1.1 voor zowel `Server` als `Client` uit en leg TLS 1.2 expliciet vast als ingeschakeld. Schakel daarnaast eventuele zwakke 3DES-cipher suites uit met `Disable-TlsCipherSuite`.

```powershell change admin
$basePath = "HKLM:\SYSTEM\CurrentControlSet\Control\SecurityProviders\SCHANNEL\Protocols"

# TLS 1.0 en TLS 1.1 uitschakelen voor zowel Server als Client
foreach ($proto in @("TLS 1.0", "TLS 1.1")) {
    foreach ($side in @("Server", "Client")) {
        $path = Join-Path -Path $basePath -ChildPath "$proto\$side"
        New-Item -Path $path -Force | Out-Null
        New-ItemProperty -Path $path -Name "Enabled" -Value 0 -PropertyType DWord -Force | Out-Null
        New-ItemProperty -Path $path -Name "DisabledByDefault" -Value 1 -PropertyType DWord -Force | Out-Null
    }
}

# TLS 1.2 expliciet inschakelen
foreach ($side in @("Server", "Client")) {
    $path = Join-Path -Path $basePath -ChildPath "TLS 1.2\$side"
    New-Item -Path $path -Force | Out-Null
    New-ItemProperty -Path $path -Name "Enabled" -Value 1 -PropertyType DWord -Force | Out-Null
    New-ItemProperty -Path $path -Name "DisabledByDefault" -Value 0 -PropertyType DWord -Force | Out-Null
}

# Zwakke 3DES-cipher suites uitschakelen indien aanwezig
Get-TlsCipherSuite -Name "*3DES*" | ForEach-Object {
    Disable-TlsCipherSuite -Name $_.Name
}
```

Schannel-protocolwijzigingen worden pas volledig actief na een herstart van de server.

```powershell danger admin
Restart-Computer -Confirm
```

## Voorbeeld

Onderstaande uitvoer toont het controleren van de Schannel-registerwaarden en de actieve TLS 1.2/1.3-ciphers op `SRV-WEB01.contoso.local` na de herstart.

```text output
PS C:\> Get-ItemProperty "HKLM:\SYSTEM\CurrentControlSet\Control\SecurityProviders\SCHANNEL\Protocols\TLS 1.0\Server" |
>>     Select-Object Enabled, DisabledByDefault

Enabled DisabledByDefault
------- -----------------
      0                 1

PS C:\> Get-TlsCipherSuite | Select-Object -First 5 Name

Name
----
TLS_AES_256_GCM_SHA384
TLS_AES_128_GCM_SHA256
TLS_ECDHE_ECDSA_WITH_AES_256_GCM_SHA384
TLS_ECDHE_ECDSA_WITH_AES_128_GCM_SHA256
TLS_ECDHE_RSA_WITH_AES_256_GCM_SHA384
```

## Veelvoorkomende fouten

- **Oudere .NET Framework-applicaties falen na het uitschakelen van TLS 1.0:** Applicaties op .NET Framework 4.x gebruiken soms nog verouderde standaardprotocollen als `SchUseStrongCrypto` ontbreekt. Stel `SchUseStrongCrypto = 1` en `SystemDefaultTlsVersions = 1` in onder `HKLM:\SOFTWARE\Microsoft\.NETFramework\v4.0.30319` (en de `Wow6432Node`-variant).
- **Vergeten van de herstart:** Schannel leest protocolinstellingen bij het opstarten van het besturingssysteem. Zonder reboot blijven TLS 1.0 en 1.1 actief, ook al staan ze in het register op `0`.
- **Verkeerde waarde voor `Enabled` (`0xFFFFFFFF` vs `1`):** Gebruik bij het inschakelen `1` (of `0xFFFFFFFF`), maar gebruik nooit een string (`REG_SZ`); Schannel negeert niet-DWORD-waarden.
- **Alleen `Server` uitschakelen en `Client` vergeten:** Zonder de `Client`-sleutels kan de server bij uitgaande verbindingen (bijvoorbeeld naar een API of SMTP-relay) alsnog terugvallen op TLS 1.0/1.1.

## Controle achteraf

Controleer na de herstart de registerwaarden, de cipher-lijst en test desgewenst een TLS 1.2-handshake tegen een lokale HTTPS- of LDAPS-poort.

```powershell safe
foreach ($proto in @("TLS 1.0", "TLS 1.1", "TLS 1.2")) {
    $p = "HKLM:\SYSTEM\CurrentControlSet\Control\SecurityProviders\SCHANNEL\Protocols\$proto\Server"
    Get-ItemProperty -Path $p -ErrorAction SilentlyContinue |
        Select-Object @{Name='Protocol';Expression={$proto}}, Enabled, DisabledByDefault
}

Get-TlsCipherSuite -Name "*3DES*"
```

Controleer in de uitvoer dat `TLS 1.0` en `TLS 1.1` beide `Enabled = 0` en `DisabledByDefault = 1` tonen, dat `TLS 1.2` op `Enabled = 1` staat en dat `Get-TlsCipherSuite -Name "*3DES*"` geen resultaten meer geeft.
---
id: wsrv-hotpatching-windows-server-2025
title: Hotpatching op Windows Server 2025 met Azure Arc: werking, vereisten en herstartcyclus
category: windows-server
subcategory: Updates & Beheer
description: Begrijp hoe Hotpatching op Windows Server 2025 via Azure Arc beveiligingsupdates toepast zonder herstart en welke vereisten en herstartcycli gelden.
kind: concept
platform: Windows Server 2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, Azure Arc, Hotpatching, VBS]
tags: [hotpatching, windows server 2025, azure arc, updates, vbs, zero reboot, patchbeheer, azcmagent, beschikbaarheid]
wp: [B1-K2-W2, P2-K2-W1]
related: [windows-server-arc-hybride-beheer-concept, wsrv-credential-guard-vbs-server, windows-server-hardening-checklist, wsrv-windows-server-licensing-kms-adba]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Traditioneel patchbeheer op Windows Server vereist maandelijks een herstart op Patch Tuesday, wat leidt tot onderhoudsvensters, geplande downtime en risico's voor bedrijfskritische workloads. Met **Hotpatching** op Windows Server 2025 Standard en Datacenter installeer je beveiligingsupdates rechtstreeks in het geheugen van draaiende processen, waardoor de meeste maandelijkse beveiligingsupdates zonder herstart actief worden.

Hotpatching voor on-premises en hybride Windows Server 2025-machines werkt via **Azure Arc** en een bijbehorend Hotpatch-abonnement in Azure Update Manager. Het mechanisme vermindert het aantal geplande herstarts van twaalf keer per jaar naar vier kwartaal-baseline-updates (plus eventuele incidentele spoedbaselines), terwijl de server binnen enkele seconden beschermd is.

| Maandtype | Aantal per jaar | Herstart vereist | Inhoud van de update |
| --- | --- | --- | --- |
| Baseline-maand (jan, apr, jul, okt) | 4 | Ja | Volledige cumulatieve update (beveiliging + niet-beveiligingsfixes) |
| Hotpatch-maand (overige 8 maanden) | 8 | Nee | Alleen beveiligingsupdates in het geheugen (kleiner pakket, sneller) |
| Ongeplande baseline | Incidenteel | Ja | Alleen bij zero-days die niet in-memory te patchen zijn |

Belangrijke technische vereisten voor Hotpatching op Windows Server 2025 zijn: x64-architectuur (AMD64), Windows Server 2025 Standard of Datacenter (Desktop Experience of Server Core), **Virtualization-Based Security (VBS)** ingeschakeld en een actieve koppeling met de Azure Connected Machine Agent (`azcmagent`).

## Stappenplan

Controleer eerst of de server draait op Windows Server 2025 (build 26100 of hoger), een 64-bits x64-processor gebruikt en of VBS actief is.

```powershell safe
Get-CimInstance -ClassName Win32_OperatingSystem |
    Select-Object Caption, Version, BuildNumber, OSArchitecture

Get-CimInstance -ClassName Win32_DeviceGuard -Namespace root\Microsoft\Windows\DeviceGuard |
    Select-Object VirtualizationBasedSecurityStatus
```

Controleer vervolgens of de Azure Connected Machine Agent aanwezig en verbonden is met Azure Arc. De daadwerkelijke inschrijving voor Hotpatching gebeurt daarna via Azure Update Manager in de Azure-portal of via Azure CLI.

```powershell safe
# Controleren of de Azure Arc-agent actief is
Get-Service -Name himds -ErrorAction SilentlyContinue | Select-Object Name, Status, StartType

# Gedetailleerde Azure Arc-verbindingsstatus tonen (indien geïnstalleerd)
if (Get-Command azcmagent -ErrorAction SilentlyContinue) {
    azcmagent show
}
```

Controleer na het activeren van Hotpatching in Azure Update Manager het huidige OS-buildnummer en de Update Build Revision (`UBR`) om te zien welke baseline- of hotpatch-versie actief is.

```powershell safe
Get-ItemProperty -Path "HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion" |
    Select-Object ProductName, CurrentBuild, UBR, DisplayVersion

Get-HotFix | Sort-Object InstalledOn -Descending | Select-Object -First 5 HotFixID, Description, InstalledOn
```

## Voorbeeld

Onderstaande uitvoer laat een geschikte Windows Server 2025-host (`SRV-SQL01.contoso.local`) zien waarop VBS actief is en de Azure Arc-agent (`himds`) verbonden is.

```text output
Caption                                    Version    BuildNumber OSArchitecture
-------                                    -------    ----------- --------------
Microsoft Windows Server 2025 Datacenter   10.0.26100 26100       64-bit

VirtualizationBasedSecurityStatus
---------------------------------
                                2

Name  Status  StartType
----  ------  ---------
himds Running Automatic

ProductName                                CurrentBuild   UBR DisplayVersion
-----------                                ------------   --- --------------
Microsoft Windows Server 2025 Datacenter   26100         2605 24H2
```

## Veelvoorkomende fouten

- **VBS niet actief op de server:** Hotpatching vereist dat `VirtualizationBasedSecurityStatus` op `2` (Running) staat. Zonder VBS weigert Azure Update Manager de server voor Hotpatching in te schrijven.
- **Conflicterend lokaal patchbeleid (WSUS/SCCM):** Wanneer een GPO de server nog naar een interne WSUS-server stuurt voor reguliere maandelijkse updates, kan de server alsnog een volledige herstart-update binnenhalen. Stem WSUS/MECM-beleid af of laat Azure Update Manager de updatebron beheren.
- **Verwachten dat herstarts helemaal verdwijnen:** In januari, april, juli en oktober blijft een gepland onderhoudsvenster met herstart nodig voor de nieuwe baseline-update. Plan deze vier vensters vooraf in de jaarplanning.
- **Gebruik van Windows Server 2025 op ARM64 of zonder licentie/abonnement:** Hotpatching voor on-premises servers vereist een actief Azure Arc Hotpatch-abonnement (per core) en x64-hardware.

## Controle achteraf

Verifieer periodiek de VBS-status, de Azure Arc-verbinding en de meest recente geïnstalleerde hotfixes om te bevestigen dat de server binnen de Hotpatch-cyclus blijft.

```powershell safe
Get-CimInstance -ClassName Win32_DeviceGuard -Namespace root\Microsoft\Windows\DeviceGuard |
    Select-Object VirtualizationBasedSecurityStatus

Get-CimInstance -ClassName Win32_OperatingSystem |
    Select-Object LastBootUpTime

Get-HotFix | Sort-Object InstalledOn -Descending | Select-Object -First 3 HotFixID, InstalledOn
```

Controleer in de uitvoer dat `VirtualizationBasedSecurityStatus` op `2` staat, dat recente beveiligingsupdates in `Get-HotFix` verschijnen en dat `LastBootUpTime` in hotpatch-maanden ongewijzigd blijft na installatie van de maandelijkse patch.
---
id: wsrv-perfmon-data-collector-sets
title: PerfMon Data Collector Sets aanmaken en plannen voor langdurige prestatieanalyse
category: windows-server
subcategory: Monitoring & Prestaties
description: Maak en plan Performance Monitor Data Collector Sets met logman en converteer blg-logbestanden met relog voor langdurige prestatieanalyse.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, PerfMon, logman, relog]
tags: [perfmon, data collector set, logman, relog, blg, monitoring, baseline, prestaties, counters, powershell]
wp: [B1-K2-W2, P2-K2-W1]
related: [server-prestaties-get-counter-perfmon, windows-server-performance-baseline-vastleggen, wsrv-resource-monitor-netwerk-schijf-bottlenecks, windows-server-diagnosepad-server-traag]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een momentopname met Task Manager of een korte `Get-Counter`-meting mist vaak piekbelastingen die zich alleen tijdens back-ups, batchverwerking of spitsuren voordoen. Met een Performance Monitor **Data Collector Set** verzamel je over meerdere uren of dagen gestructureerd prestatiemetingen naar een compact binair `.blg`-bestand op schijf.

Met het ingebouwde CLI-hulpmiddel `logman` automatiseer je het aanmaken, plannen en stoppen van Data Collector Sets identiek over meerdere servers, zonder handmatig klikwerk in `perfmon.msc`. Met `relog` en PowerShell (`Import-Counter`) zet je de opgeslagen meetreeksen daarna om naar CSV of bereken je direct gemiddelden en piekwaarden.

| Hulpmiddel / Parameter | Functie | Typisch gebruik |
| --- | --- | --- |
| `logman create counter` | Maakt een nieuwe Data Collector Set aan | Definieert counters, interval (`-si`) en uitvoermap (`-o`) |
| `logman start` / `stop` | Start of stopt een bestaande set | Handmatig of via geplande starttijd (`-b` / `-e`) |
| `logman query` | Toont status en configuratie van alle sets | Controle of de verzameling actief loopt |
| `relog` | Converteert `.blg` naar `.csv` of past interval aan | Nabewerking voor Excel, Power BI of rapportage |
| `Import-Counter` | Leest `.blg`-bestanden rechtstreeks in PowerShell | Geautomatiseerde analyse van pieken en drempelwaarden |

Kies voor langdurige metingen (24 uur of langer) een meetinterval van 15 tot 60 seconden (`-si 00:00:15`) en stel een maximale bestandsgrootte (`-max`) in zodat het logbestand de schijf nooit kan vullen.

## Stappenplan

Controleer eerst welke Data Collector Sets al op de server aanwezig zijn en maak een aparte doelmap aan voor de prestatiemetingen.

```powershell safe
logman query
Get-ChildItem -Path "C:\PerfLogs\Admin" -ErrorAction SilentlyContinue
```

Maak daarna een nieuwe Data Collector Set `ServerBaseline` aan die elke 15 seconden CPU-, geheugen-, schijf- en netwerkcounters wegschrijft naar een circulair `.blg`-bestand van maximaal 250 MB, en start de verzameling.

```powershell change admin
New-Item -Path "C:\PerfLogs\Baseline" -ItemType Directory -Force | Out-Null

logman create counter ServerBaseline `
    -f bincirc `
    -max 250 `
    -si 00:00:15 `
    -v mmddhhmm `
    -o "C:\PerfLogs\Baseline\ServerBaseline" `
    -c "\Processor(_Total)\% Processor Time" `
       "\Memory\Available MBytes" `
       "\Memory\Pages/sec" `
       "\PhysicalDisk(_Total)\Avg. Disk sec/Read" `
       "\PhysicalDisk(_Total)\Avg. Disk sec/Write" `
       "\PhysicalDisk(_Total)\Avg. Disk Queue Length" `
       "\Network Interface(*)\Bytes Total/sec"

# Data Collector Set direct starten
logman start ServerBaseline
```

Wanneer je de meting na een testperiode wilt stoppen en omzetten naar CSV of analyseren in PowerShell, gebruik je `logman stop`, `relog` en `Import-Counter`.

```powershell change admin
logman stop ServerBaseline

# Meest recente blg-bestand converteren naar CSV
$blg = Get-ChildItem -Path "C:\PerfLogs\Baseline\*.blg" | Sort-Object LastWriteTime -Descending | Select-Object -First 1
relog $blg.FullName -f csv -o "C:\PerfLogs\Baseline\ServerBaseline.csv"
```

## Voorbeeld

Onderstaande uitvoer toont de status van de nieuwe Data Collector Set en een samenvatting van het gemiddelde en maximale CPU-gebruik op `SRV-FS01.contoso.local`.

```text output
PS C:\> logman query ServerBaseline

Name:                 ServerBaseline
Status:               Running
Root Path:            C:\PerfLogs\Baseline\
Segment:              Off
Schedules:            On

Counter:
  \Processor(_Total)\% Processor Time
  \Memory\Available MBytes
  \Memory\Pages/sec
  \PhysicalDisk(_Total)\Avg. Disk sec/Read
  \PhysicalDisk(_Total)\Avg. Disk sec/Write
  \PhysicalDisk(_Total)\Avg. Disk Queue Length
  \Network Interface(*)\Bytes Total/sec

PS C:\> (Import-Counter "C:\PerfLogs\Baseline\ServerBaseline_12091430.blg").CounterSamples |
>>     Where-Object { $_.Path -like "*% processor time" } |
>>     Measure-Object -Property CookedValue -Average -Maximum |
>>     Select-Object Count, @{Name='GemCPU';Expression={[math]::Round($_.Average,2)}}, @{Name='MaxCPU';Expression={[math]::Round($_.Maximum,2)}}

Count GemCPU MaxCPU
----- ------ ------
  240  18.42  74.15
```

## Veelvoorkomende fouten

- **Schijf loopt vol door te kort interval zonder limiet:** Bij `-si 00:00:01` en tientallen wildcard-counters (`Process(*)`) groeit een `.blg`-bestand razendsnel. Gebruik daarom altijd `-f bincirc` (circulair logbestand) in combinatie met `-max 250` of `-max 500`.
- **Verzameling stopt na herstart van de server:** Een met `logman start` gestarte set start na een reboot niet automatisch opnieuw, tenzij je een schema instelt (`logman update ServerBaseline -b ...`) of een geplande taak bij systeemstart gebruikt.
- **Toegang geweigerd op de doelmap:** De service *Performance Logs & Alerts* (`pla`) schrijft standaard onder `NT AUTHORITY\LOCAL SERVICE` of `SYSTEM`. Zorg dat `SYSTEM` en `Performance Log Users` schrijfrechten hebben op de uitvoermap.
- **Taalafhankelijke counternamen:** Op niet-Engelstalige Windows-installaties kunnen Engelse counternamen een foutmelding geven; gebruik bij voorkeur Engelstalige Windows Server-installaties voor beheer- en monitoringstandaardisatie.

## Controle achteraf

Controleer met `logman query` en `Get-ChildItem` of de Data Collector Set actief draait en of het `.blg`-bestand daadwerkelijk groeit.

```powershell safe
logman query ServerBaseline
Get-ChildItem -Path "C:\PerfLogs\Baseline\*.blg" | Select-Object Name, Length, LastWriteTime
```

Controleer in de uitvoer dat `Status` op `Running` staat (of `Stopped` na afronding) en dat er een niet-leeg `.blg`-bestand aanwezig is met een recente `LastWriteTime`.
---
id: wsrv-resource-monitor-netwerk-schijf-bottlenecks
title: Bottlenecks in CPU, schijf-I/O en netwerk opsporen met Resource Monitor en PowerShell
category: windows-server
subcategory: Monitoring & Prestaties
description: Identificeer realtime knelpunten in CPU, geheugen, schijf-I/O en netwerkverkeer op Windows Server met Resource Monitor en PowerShell-cmdlets.
kind: troubleshooting
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, Resource Monitor, PerfMon]
tags: [resource monitor, resmon, bottleneck, cpu, schijf-io, netwerk, troubleshooting, get-counter, prestaties, latentie]
wp: [B1-K2-W2, P2-K2-W1]
related: [windows-server-diagnosepad-server-traag, server-prestaties-get-counter-perfmon, wsrv-perfmon-data-collector-sets, windows-server-performance-baseline-vastleggen]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer gebruikers melden dat een applicatie- of fileserver traag reageert, geeft het totale CPU-percentage in Task Manager zelden het volledige verhaal. Een server kan met 15% CPU-gebruik alsnog volledig vastlopen door hoge schijflatentie, geheugendruk (paging) of verzadigde netwerkinterfaces.

Met **Resource Monitor** (`resmon.exe`) zie je op GUI-servers direct per proces welke bestanden intensief worden gelezen of geschreven en welke TCP-verbindingen de meeste bandbreedte verbruiken. Op Server Core of via PowerShell Remoting voer je exact dezelfde gerichte bottleneck-analyse uit met `Get-Counter`, `Get-Process` en `Get-NetAdapterStatistics`.

| Subsysteem | Belangrijkste counter / indicator | Waarschuwingsdrempel | Typische oorzaak |
| --- | --- | --- | --- |
| CPU | `\Processor(_Total)\% Processor Time` & `\System\Processor Queue Length` | > 85% continu of queue > 2x aantal vCPU's | Vastgelopen workerproces, AV-scan, onderdimensionering |
| Geheugen | `\Memory\Available MBytes` & `\Memory\Pages/sec` | < 10% vrij RAM + hoge hard page faults | Geheugenlek, SQL/Java zonder geheugenlimiet |
| Schijf-I/O | `\PhysicalDisk(_Total)\Avg. Disk sec/Read` en `Write` | > 0,020 s (20 ms) aanhoudend | Trage storage-tier, back-upjob, fragmentatie/queueing |
| Netwerk | `\Network Interface(*)\Bytes Total/sec` & foutpakketten | > 80% linkcapaciteit of stijgende discards | Grote SMB-kopieën, duplex/NIC-driverprobleem |

Begin bij een trage server altijd breed over alle vier subsystemen voordat je inzoomt op één proces, zodat je symptoom en hoofdoorzaak niet door elkaar haalt.

## Stappenplan

Start op een server met Desktop Experience Resource Monitor via `resmon.exe`, of voer op elke server (ook Server Core) direct een 5-seconden momentopname uit over CPU, geheugen, schijf en netwerk.

```powershell safe
$counters = @(
    "\Processor(_Total)\% Processor Time",
    "\System\Processor Queue Length",
    "\Memory\Available MBytes",
    "\PhysicalDisk(_Total)\Avg. Disk sec/Read",
    "\PhysicalDisk(_Total)\Avg. Disk sec/Write",
    "\PhysicalDisk(_Total)\Avg. Disk Queue Length"
)

Get-Counter -Counter $counters -SampleInterval 1 -MaxSamples 5 |
    ForEach-Object { $_.CounterSamples } |
    Group-Object Path |
    Select-Object @{Name='Counter';Expression={$_.Name}},
        @{Name='Gemiddelde';Expression={[math]::Round(($_.Group.CookedValue | Measure-Object -Average).Average, 4)}},
        @{Name='Maximum';Expression={[math]::Round(($_.Group.CookedValue | Measure-Object -Maximum).Maximum, 4)}} |
    Format-Table -AutoSize
```

Zoom daarna in op de topverbruikers van CPU en geheugen en controleer netwerkstatistieken op pakketverlies of hoge doorvoer.

```powershell safe
# Top 8 processen op CPU-tijd en werkgeheugen
Get-Process | Sort-Object CPU -Descending | Select-Object -First 8 Name, Id,
    @{Name='CPU_Sec';Expression={[math]::Round($_.CPU,1)}},
    @{Name='RAM_MB';Expression={[math]::Round($_.WorkingSet64 / 1MB, 1)}} |
    Format-Table -AutoSize

# Netwerkadapter-doorvoer en fouttelllers controleren
Get-NetAdapterStatistics | Select-Object Name, ReceivedBytes, SentBytes, ReceivedDiscardedPackets, OutboundDiscardedPackets |
    Format-Table -AutoSize
```

Wil je live zien welke processen de meeste actieve TCP-verbindingen openhouden (vergelijkbaar met het tabblad *Network* in Resource Monitor), groepeer dan de uitvoer van `Get-NetTCPConnection`.

```powershell safe
Get-NetTCPConnection -State Established |
    Group-Object OwningProcess |
    Sort-Object Count -Descending |
    Select-Object -First 8 @{Name='PID';Expression={$_.Name}},
        @{Name='Proces';Expression={(Get-Process -Id $_.Name -ErrorAction SilentlyContinue).Name}},
        Count |
    Format-Table -AutoSize
```

## Voorbeeld

Onderstaande uitvoer toont een diagnose op `SRV-FS01.contoso.local` waarbij een schijf-I/O-bottleneck zichtbaar wordt door een gemiddelde schrijflatentie boven 35 ms.

```text output
Counter                                                 Gemiddelde Maximum
-------                                                 ---------- -------
\\srv-fs01\processor(_total)\% processor time              22.4100 31.8000
\\srv-fs01\system\processor queue length                    1.2000  2.0000
\\srv-fs01\memory\available mbytes                       4120.0000 4155.0000
\\srv-fs01\physicaldisk(_total)\avg. disk sec/read          0.0085  0.0142
\\srv-fs01\physicaldisk(_total)\avg. disk sec/write         0.0384  0.0612
\\srv-fs01\physicaldisk(_total)\avg. disk queue length      6.4000  9.1000
```

In deze meting zijn CPU en geheugen ruim binnen de norm, maar `avg. disk sec/write` (38,4 ms) en `avg. disk queue length` (6,4) wijzen duidelijk op een opslagknelpunt.

## Veelvoorkomende fouten

- **Verwarren van `CPU` in `Get-Process` met actueel percentage:** De eigenschap `CPU` in `Get-Process` is de cumulatieve CPU-tijd in seconden sinds de start van het proces, niet het huidige percentage. Gebruik voor live percentages de counter `\Process(*)\% Processor Time` of Resource Monitor.
- **Alleen kijken naar `_Total` bij meerdere schijven:** Een trage datavolume (`D:`) kan gemiddeld worden uitgemiddeld door een rustige `C:`-schijf. Vraag bij schijfproblemen specifiek `\PhysicalDisk(*)\Avg. Disk sec/Write` op om per schijf te meten.
- **Negeren van hypervisor-contention (CPU Ready):** Op een virtuele machine kan een trage server worden veroorzaakt door overcommitment op de fysieke host, terwijl het gast-OS zelf lage CPU-cijfers toont. Controleer daarom ook de hoststatistieken in Hyper-V of VMware.
- **Antivirus-uitsluitingen vergeten:** Real-time scans op SQL-databestanden, Hyper-V VHDX-bestanden of SYSVOL veroorzaken vaak pieken in schijfqueue zonder dat het applicatieproces zelf de boosdoener is.

## Controle achteraf

Nadat je een knelpunt hebt opgelost (bijvoorbeeld door een back-uptaak te verplaatsen of geheugen bij te plaatsen), herhaal je dezelfde 5-seconden meting en vergelijk je de waarden met je baseline.

```powershell safe
Get-Counter -Counter "\PhysicalDisk(*)\Avg. Disk sec/Read", "\PhysicalDisk(*)\Avg. Disk sec/Write", "\Processor(_Total)\% Processor Time" -SampleInterval 1 -MaxSamples 3 |
    ForEach-Object { $_.CounterSamples } |
    Select-Object Path, @{Name='Waarde';Expression={[math]::Round($_.CookedValue, 4)}} |
    Format-Table -AutoSize
```

Controleer in de uitvoer dat de schijflatentie weer ruim onder `0.0200` (20 ms) ligt en dat de CPU-belasting stabiel blijft.
---
id: wsrv-crash-dump-memory-dmp-configureren
title: Windows Server crash dumps (Kernel/Active Memory Dump) configureren voor BSOD-analyse
category: windows-server
subcategory: Monitoring & Prestaties
description: Configureer Kernel of Active Memory Dumps en het wisselbestand op Windows Server zodat bij een BSOD een bruikbaar MEMORY.DMP-bestand wordt opgeslagen.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, WinDbg, CrashControl]
tags: [crash dump, memory.dmp, bsod, bugcheck, kernel dump, active memory dump, pagefile, troubleshooting, crashcontrol]
wp: [B1-K2-W2, P2-K2-W1]
related: [windows-server-diagnosepad-server-traag, wsrv-resource-monitor-netwerk-schijf-bottlenecks, wsrv-perfmon-data-collector-sets, windows-server-hardening-checklist]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een Windows Server onverwacht herstart door een systeemcrash (Blue Screen of Death / BugCheck), is een volledig of kernel-geheugendumpbestand (`MEMORY.DMP`) vaak de enige manier om het defecte stuurprogramma of de kernel-fout definitief te achterhalen. Zonder correcte configuratie van `CrashControl` en het wisselbestand (pagefile) blijft na een crash alleen een algemene Event ID `41` over zonder oorzaak.

Op servers met veel werkgeheugen (bijvoorbeeld 64 GB tot 512 GB RAM) is een *Complete Memory Dump* onpraktisch groot. Een **Active Memory Dump** (beschikbaar op moderne Windows Server-versies) filtert ongebruikte en niet-relevante geheugenpagina's weg, waardoor het dumpbestand veel kleiner blijft en toch bijna alle informatie van een volledige dump behoudt.

| Dumptype | `CrashDumpEnabled` | `FilterPages` | Typische grootte | Gebruik |
| --- | --- | --- | --- | --- |
| Geen dump | `0` | `0` | 0 MB | Afgeraden op productieservers |
| Complete Memory Dump | `1` | `0` | 100% van fysiek RAM | Alleen bij zeer complexe gebruikersmodus-problemen |
| Active Memory Dump | `1` | `1` | 15% - 40% van RAM | Aanbevolen voor grote Windows Servers |
| Kernel Memory Dump | `2` | `0` | Meestal enkele GB's | Goed alternatief bij beperkte schijfruimte |
| Small Memory Dump (Minidump) | `3` | `0` | ~256 KB - 2 MB | Alleen basis-stacktrace, vaak te beperkt |
| Automatic Memory Dump | `7` | `0` | Variabel (Kernel) | Standaardwaarde; beheert pagefile automatisch |

Zorg er altijd voor dat er een voldoende groot wisselbestand staat op het systeemvolume (`C:`), tenzij je expliciet een `DedicatedDumpFile` hebt geconfigureerd op een ander lokaal volume.

## Stappenplan

Controleer eerst de huidige instellingen voor systeemherstel, het pad van het dumpbestand, het wisselbestand en de vrije schijfruimte op `C:`.

```powershell safe
Get-CimInstance -ClassName Win32_OSRecoveryConfiguration |
    Select-Object DebugInfoType, DebugFilePath, OverwriteExistingDebugFile, AutoReboot

Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\CrashControl" |
    Select-Object CrashDumpEnabled, FilterPages, DumpFile, Overwrite, AutoReboot

Get-CimInstance -ClassName Win32_PageFileUsage |
    Select-Object Name, AllocatedBaseSize, CurrentUsage

Get-PSDrive -Name C | Select-Object Name, @{Name='Vrij_GB';Expression={[math]::Round($_.Free / 1GB, 2)}}
```

Configureer vervolgens een **Active Memory Dump** (`CrashDumpEnabled = 1` en `FilterPages = 1`) met een vast doelpad en behoud van automatische herstart zodat de server na een crash weer online komt.

```powershell change admin
$ccPath = "HKLM:\SYSTEM\CurrentControlSet\Control\CrashControl"

# Active Memory Dump instellen (CrashDumpEnabled=1 + FilterPages=1)
Set-ItemProperty -Path $ccPath -Name "CrashDumpEnabled" -Value 1 -Type DWord
New-ItemProperty -Path $ccPath -Name "FilterPages" -Value 1 -PropertyType DWord -Force | Out-Null

# Locatie en gedrag bij overschrijven en herstarten vastleggen
Set-ItemProperty -Path $ccPath -Name "DumpFile" -Value "%SystemRoot%\MEMORY.DMP" -Type ExpandString
Set-ItemProperty -Path $ccPath -Name "Overwrite" -Value 1 -Type DWord
Set-ItemProperty -Path $ccPath -Name "AutoReboot" -Value 1 -Type DWord
```

Voor het doorvoeren van gewijzigde `CrashControl`-instellingen is een herstart van de server vereist tijdens een gepland onderhoudsvenster.

```powershell danger admin
Restart-Computer -Confirm
```

## Voorbeeld

Onderstaande uitvoer toont de geconfigureerde Active Memory Dump-instellingen en het controleren op recente BugCheck-events op `SRV-HV01.contoso.local`.

```text output
PS C:\> Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\CrashControl" |
>>     Select-Object CrashDumpEnabled, FilterPages, DumpFile, Overwrite, AutoReboot

CrashDumpEnabled : 1
FilterPages      : 1
DumpFile         : C:\Windows\MEMORY.DMP
Overwrite        : 1
AutoReboot       : 1

PS C:\> Get-WinEvent -FilterHashtable @{LogName='System'; Id=41,1001} -MaxEvents 3 |
>>     Select-Object TimeCreated, ProviderName, Id

TimeCreated          ProviderName                       Id
-----------          ------------                       --
08-12-2026 03:14:22  Microsoft-Windows-WER-SystemError  1001
08-12-2026 03:14:18  Microsoft-Windows-Kernel-Power       41
```

## Veelvoorkomende fouten

- **Geen wisselbestand op het systeemvolume:** Wanneer een beheerder `pagefile.sys` volledig naar `D:` verplaatst zonder `DedicatedDumpFile` in te stellen, kan Windows tijdens een crash geen dump wegschrijven en blijft `MEMORY.DMP` leeg of afwezig.
- **Onvoldoende vrije schijfruimte op `C:`:** Zowel het wisselbestand tijdens de crash als het uiteindelijke `MEMORY.DMP`-bestand bij het opnieuw opstarten hebben ruimte nodig. Reserveer op `C:` ruim voldoende vrije capaciteit (of wijs `DumpFile` naar een lokale dataschijf zoals `D:\Dumps\MEMORY.DMP`).
- **Vergeten om na een wijziging te herstarten:** De crashdump-stuurprogrammaketen wordt bij het opstarten geïnitialiseerd. Zonder herstart gebruikt Windows bij een crash nog de oude dumpconfiguratie.
- **Dump wordt overschreven bij herhaalde crashes:** Met `Overwrite = 1` overschrijft een tweede BSOD de eerste dump. Kopieer een gegenereerde `MEMORY.DMP` daarom direct na een incident naar een aparte analyse-map voor inspectie met WinDbg.

## Controle achteraf

Controleer na de herstart of `CrashDumpEnabled`, `FilterPages` en het wisselbestand correct staan en of eventuele eerdere BugCheck-events zichtbaar zijn in het System-logboek.

```powershell safe
Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\CrashControl" |
    Select-Object CrashDumpEnabled, FilterPages, DumpFile, AutoReboot

Get-CimInstance -ClassName Win32_PageFileUsage |
    Select-Object Name, AllocatedBaseSize

Test-Path -Path "C:\Windows\MEMORY.DMP"
```

Controleer in de uitvoer dat `CrashDumpEnabled` op `1` staat, `FilterPages` op `1` staat en dat `C:\pagefile.sys` aanwezig is in `Win32_PageFileUsage`.
---
id: wsrv-windows-server-licensing-kms-adba
title: Windows Server-activering met Active Directory-Based Activation (ADBA) en KMS beheren
category: windows-server
subcategory: Beheer & Licenties
description: Richt Active Directory-Based Activation in, beheer KMS-activering en los volumelicentieproblemen op met slmgr.vbs en PowerShell.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, Active Directory, ADBA, KMS]
tags: [licenties, activering, adba, kms, slmgr, volume activation, gvlk, csvlk, active directory, windows server]
wp: [B1-K2-W1, B1-K2-W2]
related: [wsrv-hotpatching-windows-server-2025, windows-server-hardening-checklist, adcs-enterprise-ca-concept-installatie, wsrv-adcs-ca-audit-logging-eventids]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In zakelijke Windows-omgevingen met tientallen of honderden servers is het handmatig invoeren van Multiple Activation Keys (MAK) foutgevoelig en slecht schaalbaar. Microsoft biedt twee centrale volumelicentiemethoden: **Active Directory-Based Activation (ADBA)** en **Key Management Service (KMS)**.

Met ADBA wordt de volumelicentiesleutel (CSVLK) eenmalig opgeslagen als een object in de Configuration-partitie van Active Directory. Elke lidserver met een generieke volumelicentiesleutel (GVLK) activeert zichzelf automatisch zodra hij lid wordt van het domein, zonder dat er een aparte KMS-host online hoeft te blijven en zonder minimumdrempel van 5 servers. KMS blijft vooral nodig voor werkgroepservers of niet-domeinclients.

| Kenmerk | ADBA | KMS |
| --- | --- | --- |
| Aparte activeringsserver nodig | Nee (via Active Directory) | Ja (KMS-host moet bereikbaar zijn op TCP 1688) |
| Minimale drempel voor activering | Geen (activeert vanaf 1 server) | Minimaal 5 Windows Server-hosts |
| Ondersteunt niet-domeinservers | Nee (alleen AD-domeinleden) | Ja (via DNS SRV-record `_vlmcs._tcp`) |
| Activatiegeldigheid | 180 dagen (automatische vernieuwing) | 180 dagen (automatische vernieuwing elke 7 dagen) |

Zowel ADBA als KMS gebruiken op de clientservers de officiële, publieke Generic Volume License Key (GVLK) voor de betreffende Windows Server-editie; alleen bij het inrichten van de KMS-host of het ADBA-object gebruik je je eigen Customer Specific Volume License Key (CSVLK) uit het Microsoft 365 Admin Center.

## Stappenplan

Controleer eerst op een willekeurige lidserver de huidige activeringsstatus en kijk of er al ADBA-objecten in Active Directory of KMS SRV-records in DNS aanwezig zijn.

```powershell safe
# Lokale licentiestatus opvragen
cscript //nologo C:\Windows\System32\slmgr.vbs /dli
cscript //nologo C:\Windows\System32\slmgr.vbs /xpr

# KMS SRV-record in DNS controleren
Resolve-DnsName -Name "_vlmcs._tcp.contoso.local" -Type SRV -ErrorAction SilentlyContinue

# Bestaande ADBA-activeringsobjecten in Active Directory opvragen
Import-Module ActiveDirectory
$configNC = (Get-ADRootDSE).configurationNamingContext
Get-ADObject -SearchBase "CN=Activation Objects,CN=Microsoft SPP,CN=Services,$configNC" `
    -Filter 'objectClass -eq "msSPP-ActivationObject"' -Properties Name, msSPP-CSVLKPid
```

Om ADBA in te richten op een beheerserver of domeincontroller, installeer je de rol *Volume Activation Services* en registreer je vervolgens je CSVLK online met `slmgr.vbs` (als Enterprise Admin). Vervang `<JOUW-CSVLK-SLEUTEL>` door de eigen KMS-host-sleutel uit je licentieportaal.

```powershell change admin
# Rol Volume Activation Services installeren
Install-WindowsFeature -Name VolumeActivation -IncludeManagementTools

# ADBA-object online activeren in Active Directory (Enterprise Admin vereist)
cscript //nologo C:\Windows\System32\slmgr.vbs /ad-activation-online "<JOUW-CSVLK-SLEUTEL>" "ADBA-WindowsServer2025"
```

Moet een lidserver (bijvoorbeeld na een conversie vanuit een evaluatieversie of MAK) opnieuw op de standaard GVLK worden gezet en geactiveerd, gebruik dan `slmgr.vbs /ipk` en `/ato`.

```cmd change admin
cscript //nologo C:\Windows\System32\slmgr.vbs /ipk <OFFICIELE-GVLK-VOOR-EDITIE>
cscript //nologo C:\Windows\System32\slmgr.vbs /ato
```

## Voorbeeld

Onderstaande uitvoer toont een geslaagde ADBA-verificatie en activeringscontrole op `SRV-APP02.contoso.local`.

```text output
PS C:\> cscript //nologo C:\Windows\System32\slmgr.vbs /dli

Name: Windows(R), ServerDatacenter edition
Description: Windows(R) Operating System, VOLUME_KMSCLIENT channel
Partial Product Key: XXXXX
License Status: Licensed

PS C:\> Get-ADObject -SearchBase "CN=Activation Objects,CN=Microsoft SPP,CN=Services,CN=Configuration,DC=contoso,DC=local" `
>>     -Filter 'objectClass -eq "msSPP-ActivationObject"' -Properties Name, msSPP-CSVLKPid |
>>     Select-Object Name, msSPP-CSVLKPid

Name                    msSPP-CSVLKPid
----                    --------------
ADBA-WindowsServer2025  03612-00206-471-000000-03-1033-26100.0000-3432026
```

## Veelvoorkomende fouten

- **Foutcode `0xC004F074` (KMS niet bereikbaar):** De server gebruikt geen ADBA (of het ADBA-object ondersteunt de OS-versie niet) en kan TCP-poort `1688` op de KMS-host niet bereiken. Controleer de firewall en het DNS-record `_vlmcs._tcp`.
- **Server draait nog op de Evaluation-editie:** Een Windows Server Evaluation-installatie accepteert geen GVLK met `slmgr.vbs /ipk`. Converteer de editie eerst met `DISM /Online /Set-Edition:ServerStandard /ProductKey:<GVLK> /AcceptEula`.
- **Oude CSVLK activeert Windows Server 2025 niet:** Een Windows Server 2022 CSVLK kan geen Windows Server 2025-hosts activeren. Voeg de nieuwe Windows Server 2025 CSVLK toe als ADBA-object; deze is wel achterwaarts compatibel met oudere Windows Server-versies.
- **ADBA-object aangemaakt zonder Enterprise Admin-rechten:** Omdat activeringsobjecten in de `Configuration`-partitie van het AD-forest worden opgeslagen, mislukt `/ad-activation-online` als het account alleen Domain Admin is.

## Controle achteraf

Controleer op een pas toegevoegde lidserver de gedetailleerde licentiestatus (`slmgr.vbs /dlv`) en de resterende geldigheidsduur (`slmgr.vbs /xpr`).

```powershell safe
cscript //nologo C:\Windows\System32\slmgr.vbs /dlv
cscript //nologo C:\Windows\System32\slmgr.vbs /xpr
```

Controleer in de uitvoer dat `License Status` op `Licensed` staat, dat het kanaal `VOLUME_KMSCLIENT` (of Active Directory-activering) toont en dat een geldige vervaldatum van ongeveer 180 dagen wordt weergegeven.
