---
id: windows-credential-guard-lsass-bescherming
title: LSASS en inloggegevens beschermen: RunAsPPL, VBS en Credential Guard
category: security
subcategory: Windows-security
description: Hoe LSASS inloggegevens verwerkt, waarom credential dumping een groot risico vormt, en hoe je Windows-clients en -servers beschermt met LSA Protection (RunAsPPL), Virtualization-Based Security (VBS) en Windows Defender Credential Guard.
kind: procedure
platform: Windows 10/11, Windows Server 2016/2019/2022/2025
difficulty: gevorderd
tech: [Windows, Windows Server, PowerShell, Credential Guard, VBS, LSASS, GPO]
tags: [lsass, credential guard, vbs, virtualization-based security, runasppl, lsa protection, ppl, protected process light, lsaiso, credential dumping, pass-the-hash, pass-the-ticket, mimikatz, win32_deviceguard, get-ciminstance, secure boot, tpm, uefi lock, gpo, hardening, windows security]
wp: [B1-K1-W3, B1-K2-W1, P2-K2-W1, P2-K2-W2]
related: [windows-secure-boot-controleren, windows-uac-integriteitsniveaus-beheer, ad-tiering-model-admin-hardening, kerberos-ntlm-authenticatie-klist, windows-bitlocker-schijfversleuteling, windows-gpo-security-baseline-hardening]
rights: Lokale Administrator-rechten op het systeem of domeinrechten voor het beheren van GPO's
status: practice
errorcodes: []
source: Microsoft Learn - Credential Guard overview | https://learn.microsoft.com/en-us/windows/security/identity-protection/credential-guard/ | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - Configuring Additional LSA Protection | https://learn.microsoft.com/en-us/windows/server/security/credentials-protection-and-management/configuring-additional-lsa-protection | official | niet live gecontroleerd (2026-12)
---
## Doel

Het proces **LSASS** (`lsass.exe`, *Local Security Authority Subsystem Service*) is het hart van de authenticatie op elk Windows-systeem. Het verifieert aanmeldingen, maakt toegangstokens aan en bewaart tijdelijk afgeleide inloggegevens (zoals NTLM-hashes en Kerberos-tickets) in het werkgeheugen voor Single Sign-On. In dit artikel leer je waarom LSASS een geliefd doelwit is voor aanvallers en hoe je het proces in twee lagen beschermt met **LSA Protection (`RunAsPPL`)** en **Virtualization-Based Security (VBS) met Windows Defender Credential Guard**.

## Wanneer gebruik je dit?

- Bij het verharden van Windows 10/11-werkplekken, beheerwerkstations (PAW's) en Windows Server-omgevingen.
- Wanneer je het risico op *credential dumping* en zijwaartse verplaatsing (*lateral movement* via Pass-the-Hash of Pass-the-Ticket) drastisch wilt verkleinen.
- Bij het voorbereiden van een GPO-uitrol of compliance-audit op endpointbeveiliging.

## Waarom LSASS beschermen?

Zodra een aanvaller lokale Administrator- of `SYSTEM`-rechten op één machine verkrijgt, probeert deze vaak het geheugen van `lsass.exe` uit te lezen (*credential dumping*, bekend van tools zoals Mimikatz of het maken van geheugendumps). De buitgemaakte NTLM-hashes en Kerberos Ticket Granting Tickets (TGT's) worden vervolgens zonder het echte wachtwoord te kennen hergebruikt op andere servers (*Pass-the-Hash* en *Pass-the-Ticket*).

Windows biedt twee aanvullende beschermingslagen die samen het best werken:

| Maatregel | Hoe het werkt | Wat het blokkeert | Beperking |
| --- | --- | --- | --- |
| **LSA Protection (`RunAsPPL`)** | Start `lsass.exe` als *Protected Process Light* (PPL) | Voorkomt dat niet-beveiligde processen (zelfs als Administrator) het LSASS-geheugen openen of niet-ondertekende plug-ins laden | Een aanvaller met een kwetsbare of kwaadaardige kerneldriver kan PPL soms nog omzeilen |
| **VBS + Credential Guard** | Verplaatst NTLM-hashes en Kerberos-geheimen naar een door de hypervisor geïsoleerd proces (`LsaIso.exe` in *Virtual Trust Level 1*) | Zelfs met `SYSTEM`-rechten of kerneltoegang in het normale OS (VTL 0) zijn afgeleide domeingegevens niet uit LSASS te lezen | Beschermt geen lokale accounts of apps die zelf wachtwoorden opslaan; blokkeert NTLMv1 en Kerberos Unconstrained Delegation |

## Hardware- en software-eisen voor VBS en Credential Guard

Voordat je VBS en Credential Guard via GPO uitrolt, moeten werkstations en servers aan de volgende eisen voldoen:

- **64-bits processor** met hardwarevirtualisatie (Intel VT-x of AMD-V) en **SLAT** (*Second Level Address Translation*) ingeschakeld in UEFI.
- **UEFI-firmware** (versie 2.3.1 of hoger) met **Secure Boot** ingeschakeld (geen Legacy/CSM-opstartmodus).
- **TPM 2.0** sterk aanbevolen voor platformintegriteit en ondersteuning van **UEFI lock** (zonder TPM werkt VBS op sommige systemen wel, maar zonder hardware-vergrendeling).
- **IOMMU** (Intel VT-d of AMD-Vi) aanbevolen voor bescherming tegen DMA-aanvallen.
- **Windows-editie**: Windows 10/11 Enterprise of Education, of Windows Server 2016 en nieuwer.

> [!VERIFIEER] Vanaf Windows 11 22H2 Enterprise schakelt Microsoft zowel Credential Guard als LSA Protection op geschikte nieuwe hardware vaak standaard in. Controleer voor jouw exacte Windows-build (22H2, 23H2, 24H2 of Server 2022/2025) en ADMX-versie welke opties standaard actief zijn en hoe ze heten in de Group Policy Management Console.

## Status controleren met PowerShell

Controleer eerst of de hardware-randvoorwaarden (Secure Boot en TPM) op orde zijn voordat je VBS en Credential Guard inschakelt (alleen lezen):

```powershell safe admin
Confirm-SecureBootUEFI
Get-Tpm | Select-Object TpmPresent, TpmReady, TpmEnabled, TpmActivated
```

Controleer vervolgens of VBS en Credential Guard ondersteund worden, geconfigureerd zijn en daadwerkelijk draaien met `Win32_DeviceGuard` (alleen lezen):

```powershell safe
Get-CimInstance -ClassName Win32_DeviceGuard -Namespace root\Microsoft\Windows\DeviceGuard |
    Select-Object VirtualizationBasedSecurityStatus, SecurityServicesConfigured, SecurityServicesRunning, AvailableSecurityProperties
```

Betekenis van de belangrijkste statuswaarden:

| Eigenschap | Waarde | Betekenis |
| --- | --- | --- |
| `VirtualizationBasedSecurityStatus` | `0` | VBS is niet ingeschakeld |
| `VirtualizationBasedSecurityStatus` | `1` | VBS is geconfigureerd maar draait niet (herstart of ontbrekende hardware-eis) |
| `VirtualizationBasedSecurityStatus` | `2` | VBS is ingeschakeld en actief (*Running*) |
| `SecurityServicesConfigured` / `Running` | `1` | Credential Guard |
| `SecurityServicesConfigured` / `Running` | `2` | Hypervisor-protected Code Integrity (HVCI / Geheugenintegriteit) |

Controleer daarnaast of het geïsoleerde proces `LsaIso` draait, of `RunAsPPL` staat ingesteld en of het verouderde **WDigest** geen wachtwoorden in platte tekst in het LSASS-geheugen mag opslaan (`UseLogonCredential` hoort `0` of afwezig te zijn op Windows 10/11 en Server 2016+) (alleen lezen):

```powershell safe
Get-Process -Name lsass, LsaIso -ErrorAction SilentlyContinue | Select-Object Name, Id
Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\Lsa" -Name RunAsPPL, RunAsPPLBoot -ErrorAction SilentlyContinue
Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\SecurityProviders\WDigest" -Name UseLogonCredential -ErrorAction SilentlyContinue
```

Verifieer via het System-logboek of `lsass.exe` bij de laatste start daadwerkelijk als beschermd proces is geladen (Event ID `12` van `Microsoft-Windows-Wininit`):

```powershell safe admin
Get-WinEvent -FilterHashtable @{ LogName = 'System'; ProviderName = 'Microsoft-Windows-Wininit'; Id = 12 } -MaxEvents 5 |
    Select-Object TimeCreated, Id, Message
```

> [!TIP] Voor een snel grafisch overzicht kun je op de machine ook `msinfo32` starten en onder **System Summary** kijken naar de regels *Virtualization-based security* en *Virtualization-based security Services Running*.

## Inschakelen via GPO (en lokaal testen)

### 1. Credential Guard en VBS via GPO

Maak een aparte GPO voor een pilot-OU en navigeer naar:

`Computer Configuration\Policies\Administrative Templates\System\Device Guard\Turn On Virtualization Based Security`

Stel de volgende waarden in:

1. Zet het beleid op **Enabled**.
2. **Select Platform Security Level**: kies `Secure Boot` (of `Secure Boot and DMA Protection` wanneer alle hardware IOMMU ondersteunt).
3. **Credential Guard Configuration**: kies tijdens de pilot eerst `Enabled without lock`. Zodra alle applicaties, Wi-Fi-profielen en VPN-clients stabiel werken, kun je overstappen op `Enabled with UEFI lock`.

> [!WAARSCHUWING] Kies pas voor `Enabled with UEFI lock` nadat de pilot geslaagd is. Met UEFI lock wordt de instelling in UEFI-variabelen vastgezet en kan Credential Guard niet meer op afstand via GPO of het register worden uitgeschakeld — daarvoor is dan fysieke bevestiging tijdens het opstarten vereist.

### 2. LSA Protection (`RunAsPPL`) via GPO of register

In recente ADMX-sjablonen (Windows 11 / Server 2022+) schakel je LSA Protection in via:

`Computer Configuration\Policies\Administrative Templates\System\Local Security Authority\Configure LSASS to run as a protected process` -> **Enabled with UEFI lock** of **Enabled without UEFI lock**.

Op oudere omgevingen (zonder deze ADMX-instelling) kun je de registersleutel via Group Policy Preferences (Registry) uitrollen of lokaal testen op één testmachine (vereist herstart):

```powershell change admin
New-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\Lsa" -Name "RunAsPPL" -Value 1 -PropertyType DWord -Force
```

> [!LET OP] `RunAsPPL` blokkeert niet-ondertekende LSA-plug-ins, zoals oude wachtwoordfilters of verouderde smartcard- en SSO-drivers. Test dit altijd eerst op een testmachine en controleer na een herstart het logboek `Microsoft-Windows-CodeIntegrity/Operational` op geblokkeerde DLL's (Event ID `3065` en `3066`).

## Voorbeelduitvoer

Voorbeelduitvoer van `Get-CimInstance` op een volledig beschermd werkstation (`WS-PILOT01`):

```text output
VirtualizationBasedSecurityStatus : 2
SecurityServicesConfigured        : {1, 2}
SecurityServicesRunning           : {1, 2}
AvailableSecurityProperties       : {1, 2, 3, 4, 5, 6, 7}
```

Voorbeelduitvoer van Event ID `12` (`Microsoft-Windows-Wininit`) wanneer LSA Protection actief is:

```text output
TimeCreated         Id Message
-----------         -- -------
01-12-2026 08:14:22 12 LSASS.exe was started as a protected process with level: 4
```

De combinatie `VirtualizationBasedSecurityStatus : 2` en `1` in `SecurityServicesRunning` bevestigt dat Credential Guard actief draait; level `4` bij Event ID `12` bevestigt dat `lsass.exe` als Protected Process Light is gestart.

## Veelvoorkomende fouten

- **Credential Guard inschakelen op machines met 802.1X Wi-Fi (MSCHAPv2) of legacy NTLMv1-apps.** Credential Guard blokkeert NTLMv1 en MSCHAPv2 met hergebruik van Windows-inloggegevens; stap voor enterprise Wi-Fi over op certificaat-authenticatie (EAP-TLS) of test de impact vooraf.
- **Direct `Enabled with UEFI lock` uitrollen zonder pilot.** Als een kritieke applicatie of driver botst, kun je de instelling niet snel op afstand terugdraaien via GPO.
- **Virtualisatie in de UEFI/BIOS of op een VM-hypervisor vergeten aan te zetten.** Dan blijft `VirtualizationBasedSecurityStatus` op `1` of `0` staan, ook al is de GPO wel correct verwerkt. Voor VM's is ondersteuning voor *nested virtualization* of *vTPM / VBS* op de hypervisor nodig.
- **Denken dat Credential Guard ook een lokaal Administrator-account beschermt.** Lokale accounts vallen buiten Credential Guard; combineer deze maatregel daarom altijd met Windows LAPS en gescheiden beheeraccounts.

## Controle achteraf

1. Herstart de testmachine na het toepassen van de GPO (`gpupdate /force` gevolgd door reboot).
2. Controleer met `Get-CimInstance -ClassName Win32_DeviceGuard` of `VirtualizationBasedSecurityStatus` gelijk is aan `2` en of `1` in `SecurityServicesRunning` staat.
3. Verifieer met `Get-Process LsaIso` dat het geïsoleerde LSA-proces actief is en controleer Event ID `12` voor `RunAsPPL`.
4. Controleer het logboek `Microsoft-Windows-CodeIntegrity/Operational` op geblokkeerde drivers of LSA-plug-ins en test aanmelden, Wi-Fi/VPN, RDP en netwerkshares.

---
id: windows-uac-integriteitsniveaus-beheer
title: User Account Control (UAC) en integriteitsniveaus in Windows
category: security
subcategory: Windows-security
description: Hoe User Account Control (UAC), split tokens en Mandatory Integrity Control (Low, Medium, High, System) werken, welke GPO-instellingen belangrijk zijn, hoe je tokens controleert met whoami en waarom UAC geen harde beveiligingsgrens is.
kind: concept
platform: Windows 10/11, Windows Server
difficulty: gemiddeld
tech: [Windows, Windows Server, UAC, GPO, PowerShell]
tags: [uac, user account control, split token, admin approval mode, integriteitsniveaus, integrity level, mandatory integrity control, mic, uipi, secure desktop, consentpromptbehavioradmin, enablelua, promptonsecuredesktop, filteradministratortoken, whoami, least privilege, gpo, hardening]
wp: [B1-K1-W3, B1-K2-W1, P2-K2-W1]
related: [cia-triad-least-privilege, ad-tiering-model-admin-hardening, windows-credential-guard-lsass-bescherming, windows-gpo-security-baseline-hardening, tijdelijke-verhoogde-rechten-goedkeuren, wachtwoordbeleid-laps]
rights: Standaardgebruiker voor controle met whoami; Administrator- of GPO-rechten voor configuratie
status: general
errorcodes: []
source: Microsoft Learn - How User Account Control works | https://learn.microsoft.com/en-us/windows/security/application-security/application-control/user-account-control/how-it-works | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - User Account Control Group Policy and registry key settings | https://learn.microsoft.com/en-us/windows/security/application-security/application-control/user-account-control/settings-and-configuration | official | niet live gecontroleerd (2026-12)
---
## Doel

**User Account Control (UAC)** beperkt applicaties standaard tot de rechten van een gewone gebruiker, zelfs wanneer een account lid is van de lokale groep `Administrators`. In dit artikel leer je hoe **split tokens** en **integriteitsniveaus** werken, hoe je UAC controleert met `whoami /groups` en PowerShell, welke GPO-instellingen je kiest, en waarom UAC slechts een drempel (*convenience boundary*) is en nooit gescheiden beheeraccounts vervangt.

## Wanneer gebruik je dit?

- Bij het ontwerpen van rechtenbeheer (*least privilege*) op Windows 10/11-werkplekken en Windows-servers.
- Wanneer een gebruiker of ontwikkelaar vraagt om "UAC even uit te zetten" en je technisch moet onderbouwen waarom dat onveilig is.
- Bij het troubleshooten van toegangsweigeringen in PowerShell of `cmd` terwijl je wel met een beheeraccount bent ingelogd.

## Hoe split tokens en integriteitsniveaus werken

### Admin Approval Mode en split tokens

Wanneer een gebruiker zonder beheerrechten aanmeldt, maakt Windows één **standaard toegangstoken** aan. Meldt een gebruiker aan die wél lid is van `Administrators` (met UAC ingeschakeld), dan maakt Windows in **Admin Approval Mode** twee tokens aan (een *split token*):

1. **Gefilterd standaardtoken**: alle beheergroepen (`BUILTIN\Administrators`) staan op *Deny only* en gevoelige privileges (zoals `SeDebugPrivilege`) zijn verwijderd. Explorer, browsers, e-mail en Office draaien met dit beperkte token.
2. **Volledig beheerderstoken**: wordt pas geactiveerd wanneer een proces expliciet verhoging (*elevation*) aanvraagt (bijvoorbeeld via *Als administrator uitvoeren*) en de gebruiker de UAC-prompt goedkeurt.

### Integriteitsniveaus (Mandatory Integrity Control)

Naast klassieke NTFS- en gebruikersrechten kent Windows elk proces en object een **integriteitsniveau** toe. Een proces met een lager integriteitsniveau mag standaard niet schrijven naar een object of proces op een hoger niveau. Daarnaast blokkeert **UIPI** (*User Interface Privilege Isolation*) dat een lager proces vensterberichten (zoals gesimuleerde toetsaanslagen) stuurt naar een verhoogd venster.

| Integriteitsniveau | SID | Typisch gebruik |
| --- | --- | --- |
| **Low** | `S-1-16-4096` | Sterk beperkte sandboxes (zoals browsertabbladen en beschermde preview-processen) |
| **Medium** | `S-1-16-8192` | Normale gebruikersapplicaties en niet-verhoogde processen van beheerders |
| **High** | `S-1-16-12288` | Verhoogde (*elevated*) beheerprocessen na een UAC-prompt |
| **System** | `S-1-16-16384` | Windows-kernservices (`NT AUTHORITY\SYSTEM`, `services.exe`, `lsass.exe`) |

## Huidig token en UAC-instellingen controleren

Controleer het integriteitsniveau en de status van je beheergroepen in de huidige terminal (alleen lezen):

```cmd safe
whoami /groups | findstr /i "Mandatory Administrators"
```

Wil je ook zien welke privileges actief zijn in het huidige token (bij een gefilterd token zijn dit er meestal maar enkele):

```cmd safe
whoami /priv
```

Lees alle actuele UAC-registerinstellingen op een Windows-machine uit met PowerShell en controleer direct welke accounts lid zijn van de lokale beheerdersgroep (alleen lezen):

```powershell safe
Get-ItemProperty -Path "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System" |
    Select-Object EnableLUA, ConsentPromptBehaviorAdmin, ConsentPromptBehaviorUser, PromptOnSecureDesktop, FilterAdministratorToken, LocalAccountTokenFilterPolicy

Get-LocalGroupMember -Group "Administrators" | Select-Object ObjectClass, Name, PrincipalSource
```

### Betekenis van de waarden van `ConsentPromptBehaviorAdmin`

| Waarde | Gedrag voor leden van `Administrators` | Beoordeling |
| --- | --- | --- |
| `0` | Verhoogt stilzwijgend zonder prompt (*Elevate without prompting*) | Onveilig — schakelt zichtbare controle uit |
| `1` | Vraagt om inloggegevens op de Secure Desktop | Meest strikt (goed voor beheerwerkstations) |
| `2` | Vraagt altijd om bevestiging (*Ja/Nee*) op de Secure Desktop | **Aanbevolen** (Microsoft Security Baseline) |
| `3` / `4` | Vraagt om inloggegevens of bevestiging op de gewone desktop (zonder Secure Desktop) | Minder veilig door risico op UI-manipulatie |
| `5` | Vraagt alleen om bevestiging bij niet-Windows-programma's (standaard op clients) | Gemaksvriendelijk, maar vatbaarder voor auto-elevation |

### Remote UAC en `LocalAccountTokenFilterPolicy`

Wanneer je over het netwerk (bijvoorbeeld via `\\WS-PILOT01\C$` of WinRM) aanmeldt met een **lokaal** account dat lid is van `Administrators` (anders dan het ingebouwde RID-500 `Administrator`-account), past Windows standaard **Remote UAC** toe: het token wordt gefilterd zodat je op afstand geen beheerrechten krijgt. Sommige beheerders zetten daarom `LocalAccountTokenFilterPolicy` op `1`, maar dat opent de deur voor laterale verplaatsing met hergebruikte lokale adminwachtwoorden. Laat deze waarde daarom standaard uit (`0` of afwezig) en gebruik **Windows LAPS** met unieke lokale wachtwoorden of gescheiden domein-beheeraccounts.

## Belangrijkste GPO-instellingen voor UAC

Alle UAC-instellingen via Group Policy staan onder:

`Computer Configuration\Policies\Windows Settings\Security Settings\Local Policies\Security Options`

| GPO-instelling | Registerwaarde | Aanbevolen instelling | Toelichting |
| --- | --- | --- | --- |
| `User Account Control: Run all administrators in Admin Approval Mode` | `EnableLUA` = `1` | **Enabled** | Schakelt UAC en split tokens in; zet dit nooit op `0` (breekt ook moderne Windows-apps) |
| `User Account Control: Behavior of the elevation prompt for administrators in Admin Approval Mode` | `ConsentPromptBehaviorAdmin` | `2` (Prompt for consent on the secure desktop) of `1` (Prompt for credentials on the secure desktop) | Standaard `5` slaat prompts over voor bepaalde Windows-onderdelen; `2` of `1` dwingt altijd een zichtbare prompt op de Secure Desktop af |
| `User Account Control: Behavior of the elevation prompt for standard users` | `ConsentPromptBehaviorUser` | `0` (Automatically deny) of `1` (Prompt for credentials on the secure desktop) | Kies `0` op strak beheerde werkplekken zodat standaardgebruikers geen beheerprompt kunnen uitlokken |
| `User Account Control: Switch to the secure desktop when prompting for elevation` | `PromptOnSecureDesktop` = `1` | **Enabled** | Toont de UAC-prompt op een afgeschermde desktop waar normale Medium-processen niet bij kunnen |
| `User Account Control: Admin Approval Mode for the Built-in Administrator account` | `FilterAdministratorToken` = `1` | **Enabled** | Zorgt dat ook het ingebouwde lokale `Administrator`-account (SID `-500`) met split tokens werkt |

> [!VERIFIEER] De standaardwaarde van `ConsentPromptBehaviorAdmin` op een nieuwe Windows 10/11-installatie is doorgaans `5` (*Prompt for consent for non-Windows binaries*), terwijl Microsoft Security Baselines `2` aanbevelen. Controleer bij het instellen van `ConsentPromptBehaviorUser = 0` eerst of servicedeskmedewerkers nog *Over-the-Shoulder elevation* (inloggen met admin-credentials op een gebruikerssessie) nodig hebben.

## Waarom UAC geen harde beveiligingsgrens is

Microsoft classificeert UAC nadrukkelijk als een **gemaksgrens (*convenience boundary*)** en **niet** als een harde *security boundary*:

- Zodra een gebruiker zelf lid is van de lokale groep `Administrators`, bezit diens aanmeldsessie al het potentieel voor volledige beheerrechten.
- Bij de standaardinstelling (`ConsentPromptBehaviorAdmin = 5`) mogen bepaalde vertrouwde Windows-programma's automatisch verhogen zonder prompt. In het verleden zijn er herhaaldelijk *UAC-bypasses* gevonden waarbij een Medium-proces via registersleutels in het eigen gebruikersprofiel (`HKCU`) zo'n auto-elevating Windows-onderdeel laat meeliften naar High integrity — zonder dat de gebruiker een melding ziet.
- Een gebruiker die de hele dag als lokale admin werkt en regelmatig UAC-meldingen wegklikt, ontwikkelt bovendien *prompt-moeheid* en klikt sneller op **Ja** bij een kwaadaardig proces.

### Wat wél een harde beveiligingsgrens is

1. **Dagelijks werken als standaardgebruiker**: haal eindgebruikers én beheerders uit de lokale groep `Administrators` voor hun dagelijkse account. Zonder admin-split-token in de sessie kan geen enkele UAC-bypass zonder geldige beheerder-inloggegevens rechten verhogen.
2. **Gescheiden beheeraccounts**: gebruik een apart beheeraccount per tier (werkplek, server, Active Directory) en beheer lokale administratorwachtwoorden op werkstations automatisch met **Windows LAPS**.
3. **Just-in-Time / Endpoint Privilege Management**: geef tijdelijke, gelogde rechten alleen wanneer een specifieke taak dit echt vereist.

## Voorbeelduitvoer

Voorbeelduitvoer van de UAC-registercontrole op een gehard werkstation (`WS-PILOT01`):

```text output
EnableLUA                     : 1
ConsentPromptBehaviorAdmin    : 2
ConsentPromptBehaviorUser     : 0
PromptOnSecureDesktop         : 1
FilterAdministratorToken      : 1
LocalAccountTokenFilterPolicy :
```

Voorbeelduitvoer van `whoami /groups | findstr /i "Mandatory Administrators"` in een **niet-verhoogde** opdrachtprompt van een lokale beheerder (`CONTOSO\adm-t2-jjansen`):

```text output
BUILTIN\Administrators                                       Alias            S-1-5-32-544    Group used for deny only
Mandatory Label\Medium Mandatory Level                       Label            S-1-16-8192
```

Dezelfde opdracht in een **verhoogde** (*Als administrator uitvoeren*) opdrachtprompt:

```text output
BUILTIN\Administrators                                       Alias            S-1-5-32-544    Mandatory group, Enabled by default, Enabled group, Group owner
Mandatory Label\High Mandatory Level                         Label            S-1-16-12288
```

Het verschil tussen `Group used for deny only` + `Medium Mandatory Level` en `Enabled group` + `High Mandatory Level` laat direct het split token in actie zien.

## Veelvoorkomende fouten

- **`EnableLUA` op `0` zetten om "lastige meldingen" weg te halen.** Hiermee schakel je Admin Approval Mode volledig uit, draaien alle apps permanent als High integrity en werken moderne Windows-apps en beveiligingsfuncties niet meer naar behoren.
- **Secure Desktop uitschakelen (`PromptOnSecureDesktop = 0`).** Daarmee kunnen gewone processen op het bureaublad de UAC-prompt visueel misleiden of proberen te manipuleren.
- **Denken dat een lokale admin veilig kan browsen zolang UAC aan staat.** UAC verkleint het risico op onbedoelde fouten, maar biedt geen waterdichte bescherming tegen doelgerichte malware in een sessie van een beheerder.
- **Inloggen met een Tier 0- of Domain Admin-account in een UAC-prompt op een gebruikerswerkstation.** Daarmee komen hooggeprivilegieerde inloggegevens alsnog in het geheugen van een minder vertrouwd werkstation terecht.

## Controle achteraf

1. Controleer met `Get-ItemProperty` op `HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System` of `EnableLUA` en `PromptOnSecureDesktop` op `1` staan en of `ConsentPromptBehaviorAdmin` op `1` of `2` staat.
2. Controleer op een werkstation met `Get-LocalGroupMember -Group "Administrators"` dat gewone gebruikersaccounts géén lid zijn van de lokale beheerdersgroep.
3. Test met een normale opdrachtprompt en een verhoogde opdrachtprompt via `whoami /groups` of het integriteitsniveau correct wisselt tussen `Medium` en `High`.

---
id: windows-smb-signing-encryptie-ntlm-hardening
title: Windows-netwerkprotocollen verharden: SMBv1, SMB Signing/Encryption, NTLM en LLMNR
category: security
subcategory: Windows-security
description: Stapsgewijze verharding van Windows-netwerkprotocollen: SMBv1 auditen en uitschakelen, SMB Signing en SMB Encryption afdwingen, NTLMv1 blokkeren via LmCompatibilityLevel en LLMNR/NetBIOS-NS uitschakelen tegen relay-aanvallen.
kind: procedure
platform: Windows 10/11, Windows Server 2016/2019/2022/2025
difficulty: gemiddeld
tech: [Windows, Windows Server, SMB, NTLM, PowerShell, GPO]
tags: [smb, smbv1, smb signing, smb encryption, get-smbserverconfiguration, set-smbserverconfiguration, get-smbclientconfiguration, ntlm, ntlmv1, ntlmv2, lmcompatibilitylevel, llmnr, netbios, nbt-ns, enablemulticast, settcpipnetbios, ntlm relay, gpo, hardening, netwerkprotocollen]
wp: [B1-K1-W3, B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [kerberos-ntlm-authenticatie-klist, windows-firewall-regels, windows-gpo-security-baseline-hardening, windows-credential-guard-lsass-bescherming, ad-tiering-model-admin-hardening, hardening-checklist-windows-linux]
rights: Lokale Administrator-rechten op servers/clients en GPO- of DHCP-beheerrechten voor domeinbrede uitrol
status: practice
errorcodes: []
source: Microsoft Learn - SMB security enhancements | https://learn.microsoft.com/en-us/windows-server/storage/file-server/smb-security | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - Detect, enable, and disable SMBv1, SMBv2, and SMBv3 in Windows | https://learn.microsoft.com/en-us/windows-server/storage/file-server/troubleshoot/detect-enable-and-disable-smbv1-v2-v3 | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - Network security: LAN Manager authentication level | https://learn.microsoft.com/en-us/previous-versions/windows/it-pro/windows-10/security/threat-protection/security-policy-settings/network-security-lan-manager-authentication-level | official | niet live gecontroleerd (2026-12)
---
## Doel

Standaard ondersteunt Windows uit compatibiliteit soms nog verouderde of onvoldoende geharde netwerkprotocollen. Daarmee worden interne netwerken kwetsbaar voor afluisteren, pakketmanipulatie en *credential relay*-aanvallen. In deze procedure controleer en verhard je vier belangrijke lagen: **SMBv1 uitschakelen**, **SMB Signing en Encryption afdwingen**, **LM/NTLMv1 blokkeren** en **LLMNR / NetBIOS-NS uitschakelen**.

## Wanneer gebruik je dit?

- Bij het inrichten van een nieuwe Windows Server (fileserver, applicatieserver of domeincontroller).
- Na een interne pentest of kwetsbaarheidsscan met bevindingen zoals *"SMB signing not required"*, *"SMBv1 enabled"* of *"LLMNR/NBT-NS active"*.
- Als vast onderdeel van een netwerk- en werkplekhardeningtraject.

## Overzicht van de vier verhardingsmaatregelen

| Onderdeel | Risico zonder verharding | Defensieve maatregel |
| --- | --- | --- |
| **SMBv1** | Verouderd protocol zonder moderne encryptie; vector voor wormen zoals WannaCry (EternalBlue) | Eerst gebruik auditen, daarna volledig uitschakelen en verwijderen |
| **SMB Signing & Encryption** | Zonder verplichte signing zijn NTLM/SMB-relay en manipulatie onderweg mogelijk; zonder encryptie is bestandsverkeer leesbaar op de lijn | Signing afdwingen op client en server (`RequireSecuritySignature = $true`); encryptie aanzetten op gevoelige shares |
| **NTLMv1 (`LmCompatibilityLevel`)** | LM en NTLMv1 gebruiken zwakke cryptografie die snel offline te kraken is | Alleen NTLMv2 toestaan en LM/NTLMv1 weigeren (`LmCompatibilityLevel = 5`) |
| **LLMNR & NetBIOS-NS** | Broadcast/multicast-terugval bij een DNS-misser kan op het lokale subnet worden misbruikt om authenticatieverzoeken om te leiden | LLMNR uitschakelen via GPO (`EnableMulticast = 0`) en NetBIOS over TCP/IP uitschakelen via DHCP of netwerkconfiguratie |

## Stap 1: SMBv1 controleren, auditen en uitschakelen

Controleer eerst de huidige SMB-configuratie op de server en client (alleen lezen):

```powershell safe admin
Get-SmbServerConfiguration |
    Select-Object EnableSMB1Protocol, EnableSMB2Protocol, AuditSmb1Access, RequireSecuritySignature, EnableSecuritySignature, EncryptData
Get-SmbClientConfiguration |
    Select-Object RequireSecuritySignature, EnableSecuritySignature
```

Controleer of de optionele SMBv1-functie op een Windows-client of Windows Server nog is geïnstalleerd (alleen lezen):

```powershell safe admin
# Op Windows 10/11:
Get-WindowsOptionalFeature -Online -FeatureName SMB1Protocol | Select-Object FeatureName, State

# Op Windows Server (met ServerManager-module):
Get-WindowsFeature -Name FS-SMB1 | Select-Object Name, InstallState
```

> [!TIP] Weet je niet zeker of oude multifunctionele printers, scanners of een oude NAS nog SMBv1 gebruiken op een fileserver? Schakel dan eerst tijdelijk auditing in met `Set-SmbServerConfiguration -AuditSmb1Access $true` en controleer het logboek `Microsoft-Windows-SMBServer/Audit` (Event ID `3000`) voordat je SMBv1 definitief uitzet.

Schakel SMBv1 uit zodra er geen legitieme afhankelijkheden meer zijn (wijzigt serverconfiguratie en Windows-onderdelen; herstart vereist na verwijderen van de feature):

```powershell change admin
Set-SmbServerConfiguration -EnableSMB1Protocol $false -Force
Disable-WindowsOptionalFeature -Online -FeatureName SMB1Protocol -NoRestart
```

Op Windows Server verwijder je de functie met `Uninstall-WindowsFeature -Name FS-SMB1`.

## Stap 2: SMB Signing en SMB Encryption afdwingen

Met **SMB Signing** wordt elk SMB-pakket cryptografisch ondertekend zodat manipulatie en SMB-relay mislukken. Met **SMB Encryption** (SMBv3+) wordt de inhoud van bestandsverkeer volledig versleuteld.

Controleer eerst welke shares op een fileserver al versleuteld zijn (alleen lezen):

```powershell safe admin
Get-SmbShare | Select-Object Name, Path, EncryptData
```

Dwing SMB Signing lokaal af op server en client, en schakel SMB Encryption in voor een gevoelige share (wijzigt SMB-configuratie):

```powershell change admin
Set-SmbServerConfiguration -RequireSecuritySignature $true -EnableSecuritySignature $true -Force
Set-SmbClientConfiguration -RequireSecuritySignature $true -EnableSecuritySignature $true -Force

# SMB-encryptie afdwingen op een specifieke gevoelige share:
Set-SmbShare -Name "HR-Documenten" -EncryptData $true -Force
```

Voor domeinbrede uitrol configureer je SMB Signing via GPO onder `Computer Configuration\Policies\Windows Settings\Security Settings\Local Policies\Security Options`:

- `Microsoft network server: Digitally sign communications (always)` -> **Enabled**
- `Microsoft network client: Digitally sign communications (always)` -> **Enabled**

> [!VERIFIEER] Vanaf Windows 11 24H2 en Windows Server 2025 dwingt Microsoft SMB Signing standaard af voor alle uitgaande verbindingen. Controleer bij het inschakelen van SMB Signing of oudere Linux-Samba-servers, NAS-apparaten of netwerkscanners SMBv2/v3-signing ondersteunen.

## Stap 3: NTLMv1 blokkeren (`LmCompatibilityLevel = 5`)

Controleer eerst de huidige waarde van `LmCompatibilityLevel` in het register (alleen lezen):

```powershell safe
Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\Lsa" -Name LmCompatibilityLevel -ErrorAction SilentlyContinue
```

| Waarde | Betekenis (samenvatting) | Beoordeling |
| --- | --- | --- |
| `0` t/m `2` | Verstuurt LM en/of NTLMv1 | Onveilig |
| `3` | Verstuurt alleen NTLMv2 (accepteert nog LM/NTLMv1 inkomend) | Onvoldoende op servers |
| `4` | Verstuurt alleen NTLMv2; weigert LM (accepteert nog NTLMv1) | Nog kwetsbaar voor NTLMv1 |
| `5` | **Verstuurt alleen NTLMv2; weigert LM en NTLMv1** | **Aanbevolen** |

Stel dit centraal in via GPO onder `Computer Configuration\Policies\Windows Settings\Security Settings\Local Policies\Security Options`:

- `Network security: LAN Manager authentication level` -> **Send NTLMv2 response only. Refuse LM & NTLM** (`LmCompatibilityLevel = 5`).

> [!VERIFIEER] Het afdwingen van `LmCompatibilityLevel = 5` kan verouderde netwerkprinters, NAS-apparaten, industriële besturingen of oude applicatieservers verbreken die nog NTLMv1 gebruiken. Schakel daarom vooraf NTLM-auditing in via GPO (`Network security: Restrict NTLM: Audit Incoming NTLM Traffic`) en controleer het logboek `Microsoft-Windows-NTLM/Operational` en Event ID `4624` (pakketnaam `NTLM V1`) voordat je breed uitrolt.

## Stap 4: LLMNR en NetBIOS-NS uitschakelen

Wanneer een gebruiker een onjuiste servernaam intypt en DNS geen antwoord geeft, valt Windows zonder hardening terug op multicast/broadcast via **LLMNR** (UDP 5355) en **NetBIOS-NS** (UDP 137). In een gehard netwerk hoort alle naamomzetting via DNS te lopen.

Controleer de huidige status van LLMNR en NetBIOS over TCP/IP (alleen lezen):

```powershell safe
Get-ItemProperty -Path "HKLM:\SOFTWARE\Policies\Microsoft\Windows NT\DNSClient" -Name EnableMulticast -ErrorAction SilentlyContinue
Get-CimInstance -ClassName Win32_NetworkAdapterConfiguration -Filter "IPEnabled = TRUE" |
    Select-Object Description, TcpipNetbiosOptions
```

Bij `TcpipNetbiosOptions` betekent `0` = standaard via DHCP, `1` = ingeschakeld en `2` = uitgeschakeld.

- **LLMNR uitschakelen via GPO**: `Computer Configuration\Policies\Administrative Templates\Network\DNS Client\Turn off multicast name resolution` -> **Enabled** (zet registerwaarde `EnableMulticast` op `0`).
- **NetBIOS-NS uitschakelen voor DHCP-clients**: configureer op de Windows DHCP-server onder *Scope Options* -> tabblad *Advanced* -> Vendor class `Microsoft Options` -> optie `001 Microsoft Disable Netbios Option` met waarde `0x2`.
- **NetBIOS-NS uitschakelen op servers met een statisch IP-adres** (wijzigt netwerkinterface-instelling):

```powershell change admin
Get-CimInstance -ClassName Win32_NetworkAdapterConfiguration -Filter "IPEnabled = TRUE" |
    Invoke-CimMethod -MethodName SetTcpipNetbios -Arguments @{ TcpipNetbiosOptions = [uint32]2 }
```

## Voorbeelduitvoer

Voorbeelduitvoer van `Get-SmbServerConfiguration` op een verharde fileserver (`SRV-FILE01.contoso.local`):

```text output
EnableSMB1Protocol       : False
EnableSMB2Protocol       : True
AuditSmb1Access          : False
RequireSecuritySignature : True
EnableSecuritySignature  : True
EncryptData              : False
```

Voorbeelduitvoer van de controle op LLMNR en NetBIOS op `SRV-FILE01`:

```text output
EnableMulticast : 0

Description                           TcpipNetbiosOptions
-----------                           -------------------
Microsoft Hyper-V Network Adapter                       2
```

## Veelvoorkomende fouten

- **SMB Signing alleen op servers aanzetten en niet op clients (of omgekeerd).** Signing werkt pas veilig over het hele netwerk wanneer zowel client- als serverzijde signing afdwingen; anders blijven niet-verplichte endpoints alsnog kwetsbaar voor SMB-relay.
- **`EncryptData = $true` globaal op een fileserver aanzetten zonder compatibiliteitscheck.** Oudere clients die geen SMBv3 ondersteunen kunnen dan geen verbinding meer maken (tenzij `RejectUnencryptedAccess` bewust op `$false` staat, wat de versleuteling weer afzwakt). Begin bij voorkeur per gevoelige share.
- **Alleen LLMNR uitzetten en NetBIOS-NS vergeten.** Zodra LLMNR uit staat, valt Windows alsnog terug op NetBIOS-NS op poort UDP 137 als NetBIOS over TCP/IP nog actief is.
- **Geen goede DNS-inrichting hebben vóór het uitzetten van LLMNR/NetBIOS.** Zorg dat alle legitieme interne servers correcte A/AAAA-records in DNS hebben en dat DNS-suffixzoeklijsten kloppen.

## Controle achteraf

1. Verifieer op een testserver en testwerkstation met `Get-SmbServerConfiguration` en `Get-SmbClientConfiguration` dat `EnableSMB1Protocol` op `False` staat en `RequireSecuritySignature` op `True`.
2. Controleer met `Get-ItemProperty` dat `LmCompatibilityLevel` op `5` staat en `EnableMulticast` op `0`.
3. Voer `ipconfig /all` uit op een DHCP-werkstation en controleer dat bij de actieve adapter staat: `NetBIOS over Tcpip . . . . . . . . : Disabled`.
4. Test bestandsdeling, printen, aanmelden en bedrijfskritische applicaties vanuit een pilot-OU en controleer het Event Log op authenticatiefouten.

---
id: ad-tiering-model-admin-hardening
title: Active Directory Tiering Model en beheeraccounts beveiligen
category: security
subcategory: Active Directory-security
description: Het klassieke Tier 0/1/2-model en Microsofts Enterprise Access Model, het scheiden van dagelijkse en beheeraccounts, Privileged Access Workstations (PAW), de groep Protected Users en logon-restricties via GPO.
kind: concept
platform: Windows Server (Active Directory), Windows 10/11 (PAW)
difficulty: gevorderd
tech: [Windows Server, Active Directory, Windows, GPO, PowerShell, PAW]
tags: [active directory, ad tiering, tier 0, tier 1, tier 2, enterprise access model, paw, privileged access workstation, protected users, domain admins, accountnotdelegated, deny log on locally, deny access to this computer from the network, user rights assignment, credential theft, lateral movement, gpo, hardening]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W1, P2-K2-W1]
related: [cia-triad-least-privilege, windows-credential-guard-lsass-bescherming, windows-uac-integriteitsniveaus-beheer, ad-kerberoasting-asrep-delegation-hardening, gpo-ontwerp-ou-structuur-richtlijnen, wachtwoordbeleid-laps]
rights: Domain Admin-rechten voor het inrichten van Tier 0-GPO's en Protected Users; leesrechten in AD voor audits
status: general
errorcodes: []
source: Microsoft Learn - Securing privileged access: Enterprise access model | https://learn.microsoft.com/en-us/security/privileged-access-strategy/privileged-access-access-model | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - Protected Users Security Group | https://learn.microsoft.com/en-us/windows-server/security/credentials-protection-and-management/protected-users-security-group | official | niet live gecontroleerd (2026-12)
---
## Doel

Eén gecompromitteerd werkstation mag nooit kunnen leiden tot volledige overname van het Active Directory-domein. Toch gebeurt dat in de praktijk vaak wanneer beheerders met een `Domain Admin`-account inloggen op gewone werkplekken of applicatieservers. In dit artikel leer je hoe het **Active Directory Tiering Model** (en het moderne **Enterprise Access Model**), gescheiden beheeraccounts, **Privileged Access Workstations (PAW)**, de groep **Protected Users** en **GPO logon-restricties** die aanvalsketen doorbreken.

## Wanneer gebruik je dit?

- Bij het ontwerpen of herstructureren van een Active Directory OU-structuur en beheermodel.
- Wanneer je na een security-audit de blootstelling van `Domain Admins` en serverbeheeraccounts wilt terugdringen.
- Bij het vastleggen van beheerafspraken voor servicedesk (Tier 2), serverbeheer (Tier 1) en AD-/identiteitsbeheer (Tier 0).

## Het Tier 0 / Tier 1 / Tier 2-model en Enterprise Access Model

De kernregel van tiering is eenvoudig maar strikt: **een beheeraccount uit een hogere (meer vertrouwde) tier mag nooit aanmelden op een systeem in een lagere tier**. Daardoor komen hooggeprivilegieerde inloggegevens nooit in het geheugen van een minder vertrouwd systeem terecht.

| Tier | Onderdelen (voorbeelden) | Wie beheert dit? | Risico bij compromittering |
| --- | --- | --- | --- |
| **Tier 0** | Domain Controllers, AD-database, PKI (AD CS), AD FS, Entra Connect, back-upservers en hypervisors die DC's draaien, Tier 0-PAW's | Alleen Tier 0-beheerders (`Domain Admins`, specifieke Tier 0-groepen) | Volledige controle over alle identiteiten en systemen in het domein |
| **Tier 1** | Member servers: fileservers, applicatieservers, databaseservers, webservers, printservers | Aparte Tier 1-serverbeheeraccounts | Toegang tot bedrijfsdata en applicaties op die servers, maar géén controle over AD |
| **Tier 2** | Werkstations, laptops, VDI's, eindgebruikersapparaten | Tier 2-werkplekbeheerders (en lokale admin via Windows LAPS) | Beperkt tot werkplekken; aanvallers kunnen niet direct doorstoten naar Tier 1 of Tier 0 |

### Relatie met het Enterprise Access Model (EAM)

In moderne hybride omgevingen met Microsoft Entra ID en SaaS-diensten gebruikt Microsoft als opvolger het **Enterprise Access Model**:

- **Control Plane** (Tier 0 + cloudidentiteitsbeheer zoals Entra Global Admins en identiteitssynchronisatie).
- **Management Plane** (beheerplatformen zoals Intune, endpointmanagement, SIEM en back-up).
- **Data / Workload Plane** (servers, databases en applicaties — vergelijkbaar met Tier 1).
- **User Access / App Access** (eindgebruikers en werkstations — vergelijkbaar met Tier 2).

> [!VERIFIEER] Microsoft hanteert in actuele documentatie het Enterprise Access Model als overkoepelend Zero Trust-raamwerk, terwijl het klassieke Tier 0/1/2-model voor de on-premises Active Directory OU- en GPO-inrichting nog steeds de gangbare praktijk is. Stem de exacte indeling (vooral waar hypervisors, back-upservers en patchservers vallen) af op jouw architectuur: elk systeem waarmee je een DC kunt beheren of kopiëren hoort in **Tier 0**.

### Voorbeeld van een duidelijke Tiering OU-structuur

Een heldere OU-indeling maakt het koppelen van GPO's en delegatie overzichtelijk en voorkomt dat instellingen per ongeluk doorlekken naar een andere tier:

```text output
contoso.local
├── OU=Admin
│   ├── OU=Tier0 (Accounts, Groepen, PAWs, Tier0-Servers)
│   ├── OU=Tier1 (Accounts, Groepen, Beheergroepen)
│   └── OU=Tier2 (Accounts, Groepen, Servicedesk)
├── OU=Domain Controllers (Tier 0 — standaard OU)
├── OU=Tier1-Servers (Fileservers, Applicatieservers, Databases)
└── OU=Tier2-Werkstations (Kantoor-PCs, Laptops, Pilot-OU)
```

## Scheiden van accounts en Privileged Access Workstations (PAW)

### Apart account per rol

Geef elke beheerder gescheiden accounts met duidelijke naamgevingsconventies en verschillende wachtwoorden (en MFA waar ondersteund):

- **Dagelijks account** (`j.jansen`): voor e-mail, internet, Teams en Office — nul beheerrechten.
- **Tier 2-adminaccount** (`adm-t2-jjansen`): alleen beheerrechten op de werkstations-OU (Tier 2).
- **Tier 1-adminaccount** (`adm-t1-jjansen`): alleen beheerrechten op de servers-OU (Tier 1).
- **Tier 0-adminaccount** (`adm-t0-jjansen`): uitsluitend voor Domain Controllers en Tier 0-componenten.

### Privileged Access Workstation (PAW)

Zelfs met gescheiden accounts blijft het gevaarlijk om vanuit een gewone kantoorlaptop (waarop e-mail en browser draaien) een RDP- of RSAT-sessie naar een Domain Controller te openen: een keylogger op de kantoorlaptop leest dan alsnog het Tier 0-wachtwoord mee.

Een **PAW** is een apart, sterk gehard beheerwerkstation (bij voorkeur fysiek gescheiden of een strikt geïsoleerde beheerhost):

- **Geen** e-mailclient, **geen** algemeen internetgebruik en **geen** kantoorapplicaties.
- Volledig verhard met BitLocker, Secure Boot, Credential Guard, AppLocker/WDAC en strikte uitgaande firewallregels (alleen beheerpoorten naar Tier 0-doelsystemen).
- Sterke authenticatie (smartcard, FIDO2 of Windows Hello for Business).

## De AD-groep `Protected Users`

De ingebouwde beveiligingsgroep **Protected Users** (volledige functionaliteit bij Domain Functional Level Windows Server 2012 R2 of hoger) geeft menselijke beheeraccounts automatisch extra cryptografische bescherming tegen credential theft:

- **Geen NTLM-authenticatie** meer mogelijk (alleen Kerberos).
- **Geen DES of RC4** bij Kerberos pre-authentication (alleen AES).
- **Geen Kerberos-delegation** mogelijk (het account mag nooit worden gedelegeerd).
- **Korte TGT-geldigheid** van 4 uur (niet automatisch vernieuwbaar zonder opnieuw aan te melden).
- **Geen offline opgeslagen inloggegevens** (*cached credentials*) en geen platte-tekst caching in WDigest/CredSSP.

> [!WAARSCHUWING] Plaats **nooit** serviceaccounts, computeraccounts of het ingebouwde `krbtgt`-account in `Protected Users`, omdat services die NTLM of lange tickets gebruiken dan uitvallen. Test lidmaatschap eerst op één eigen beheeraccount en bewaar een gedocumenteerd noodaccount (*break-glass*) buiten experimentele wijzigingen.

## Logon-restricties technisch afdwingen via GPO

Beleid op papier is niet genoeg: dwing tier-scheiding technisch af via GPO's onder `Computer Configuration\Policies\Windows Settings\Security Settings\Local Policies\User Rights Assignment`.

Koppel op **Tier 1-OU (Member Servers)** en **Tier 2-OU (Werkstations)** een GPO die de Tier 0-beheergroepen (`Domain Admins`, `Enterprise Admins`, `Schema Admins` en je eigen `GRP-Tier0-Admins`) blokkeert met deze vijf rechten:

1. `Deny log on locally`
2. `Deny log on through Remote Desktop Services`
3. `Deny access to this computer from the network`
4. `Deny log on as a batch job`
5. `Deny log on as a service`

Voeg op de **Tier 2-OU (Werkstations)** aan dezelfde vijf rechten ook de groep `GRP-Tier1-Admins` toe, zodat serverbeheerders niet op gebruikerswerkstations kunnen aanmelden.

> [!GEVAAR] Zet op **Domain Controllers (Tier 0)** nooit gewone gebruikers of `Authenticated Users` in `Deny access to this computer from the network`. Werkstations en gebruikers hebben netwerktoegang tot Domain Controllers nodig voor Kerberos, LDAP en SYSVOL; het blokkeren daarvan legt het hele domein plat. Beperk op DC's alleen lokaal aanmelden en RDP tot Tier 0-beheerders.

## Beheeraccounts auditen en harden met PowerShell

Controleer het Domain Functional Level en inventariseer welke accounts lid zijn van hooggeprivilegieerde groepen (alleen lezen):

```powershell safe
(Get-ADDomain).DomainMode

$groepen = @('Domain Admins', 'Enterprise Admins', 'Schema Admins', 'Protected Users')
foreach ($groep in $groepen) {
    Get-ADGroupMember -Identity $groep -Recursive -ErrorAction SilentlyContinue |
        Select-Object @{ Name = 'Groep'; Expression = { $groep } }, SamAccountName, Name, ObjectClass
}
```

Controleer of alle menselijke leden van `Domain Admins` beveiligd zijn met `AccountNotDelegated` en lid zijn van `Protected Users` (alleen lezen):

```powershell safe
Get-ADGroupMember -Identity 'Domain Admins' |
    Where-Object { $_.ObjectClass -eq 'user' } |
    ForEach-Object {
        Get-ADUser -Identity $_.SamAccountName -Properties AccountNotDelegated, MemberOf, PasswordLastSet, Enabled
    } |
    Select-Object SamAccountName, Enabled, AccountNotDelegated, PasswordLastSet,
        @{ Name = 'InProtectedUsers'; Expression = { ($_.MemberOf -match 'CN=Protected Users,').Count -gt 0 } }
```

Schakel `AccountNotDelegated` in en voeg een getest Tier 0-beheeraccount toe aan `Protected Users` (wijzigt AD-object en groepslidmaatschap):

```powershell change admin
Set-ADAccountControl -Identity 'adm-t0-jjansen' -AccountNotDelegated $true
Add-ADGroupMember -Identity 'Protected Users' -Members 'adm-t0-jjansen'
```

## Voorbeelduitvoer

Voorbeelduitvoer van de audit op `Domain Admins` in `contoso.local`:

```text output
SamAccountName  Enabled AccountNotDelegated PasswordLastSet     InProtectedUsers
--------------  ------- ------------------- ---------------     ----------------
Administrator      True               False 14-03-2025 11:02:18            False
adm-t0-jjansen     True                True 18-11-2026 09:40:05             True
svc-backup         True               False 02-01-2024 14:15:00            False
```

In deze uitvoer valt direct een kritieke fout op: `svc-backup` is een serviceaccount dat lid is van `Domain Admins` met een oud wachtwoord en zonder delegatiebescherming. Zo'n account moet uit `Domain Admins` worden verwijderd en minimale, gerichte rechten krijgen.

## Veelvoorkomende fouten

- **Hypervisors, back-upservers of antivirus-managementservers in Tier 1 plaatsen.** Wie volledige rechten heeft op een VMware/Hyper-V-host of back-upserver waarop een Domain Controller draait, kan een kopie van `ntds.dit` maken en daarmee alsnog Tier 0 overnemen. Deze systemen horen strikt in Tier 0.
- **Serviceaccounts lid maken van `Domain Admins`.** Serviceaccounts draaien vaak op Tier 1-servers; daarmee lekken Tier 0-rechten direct naar Tier 1.
- **Tiering-GPO's testen zonder aparte pilot-OU en zonder noodtoegang.** Een foutieve `Deny`-regel kan beheertoegang tot servers blokkeren; test altijd eerst op één testserver en één testwerkstation.
- **Vanaf een gewone werkplek via RDP naar een PAW of jumphost verbinden.** De beveiligingsketen is dan nog steeds zo zwak als de niet-geharde kantoorwerkplek waarop je typt.

## Controle achteraf

1. Controleer met de PowerShell-audit dat er geen dagelijkse gebruikersaccounts of serviceaccounts meer in `Domain Admins`, `Enterprise Admins` of `Schema Admins` staan.
2. Test op een Tier 2-testwerkstation (in de pilot-OU) of aanmelden met een Tier 0- of Tier 1-account (zowel lokaal als via RDP en `\\WS-PILOT01\C$`) netjes wordt geweigerd.
3. Verifieer met `klist` tijdens een sessie van een `Protected Users`-account dat het TGT maximaal 4 uur geldig is en met AES is versleuteld.
4. Controleer of de GPO-beveiliging en delegatie op de Tier 0-OU zodanig zijn ingesteld dat alleen Tier 0-admins Tier 0-GPO's kunnen bewerken.

---
id: ad-kerberoasting-asrep-delegation-hardening
title: Actief verdedigen tegen Kerberoasting, AS-REP Roasting en onveilige delegation in AD
category: security
subcategory: Active Directory-security
description: Defensieve gids voor het opsporen, detecteren en verhelpen van veelvoorkomende Kerberos-configuratierisico's in Active Directory: Kerberoasting (SPN's op gebruikersaccounts), AS-REP Roasting (DoesNotRequirePreAuth) en onveilige Unconstrained Delegation.
kind: procedure
platform: Windows Server (Active Directory)
difficulty: gevorderd
tech: [Windows Server, Active Directory, Kerberos, PowerShell, Windows, gMSA]
tags: [active directory, kerberos, kerberoasting, as-rep roasting, unconstrained delegation, spn, serviceprincipalname, doesnotrequirepreauth, trustedfordelegation, gmsa, aes256, rc4, get-aduser, get-adcomputer, set-adaccountcontrol, event 4769, event 4768, ad hardening, defensief]
wp: [B1-K2-W1, B1-K3-W1, P2-K2-W1, P2-K2-W2]
related: [kerberos-ntlm-authenticatie-klist, ad-gmsa-gebruik-beheren, ad-tiering-model-admin-hardening, serviceaccounts-eigenaarschap-levenscyclus, windows-security-event-ids-4624-4625, ad-verouderde-accounts-computers-opruimen]
rights: Leesrechten in Active Directory voor auditen; Domain Admin- of gedelegeerde AD-rechten voor wijzigingen en DC-logboeken
status: practice
errorcodes: []
source: Microsoft Learn - Kerberos Authentication Overview | https://learn.microsoft.com/en-us/windows-server/security/kerberos/kerberos-authentication-overview | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - Group Managed Service Accounts Overview | https://learn.microsoft.com/en-us/windows-server/security/group-managed-service-accounts/group-managed-service-accounts-overview | official | niet live gecontroleerd (2026-12)
---
## Doel

Veel aanvallen in Active Directory maken geen gebruik van een softwarelek in Windows, maar van onveilige Kerberos-instellingen op serviceaccounts en servers. In dit artikel bekijk je vanuit een **strikt defensief beheerperspectief** drie veelvoorkomende risico's — **Kerberoasting**, **AS-REP Roasting** en **Unconstrained Delegation** — en leer je hoe je ze opspoort met PowerShell, herkent in Domain Controller-logs en structureel verhelpt.

## Wanneer gebruik je dit?

- Tijdens een periodieke Active Directory security-audit of na het overnemen van een bestaand domein.
- Bij het opschonen van oude serviceaccounts en verouderde applicatieservers.
- Wanneer je SIEM- of logdetectieregels inricht op Kerberos-gebeurtenissen (`4768` en `4769`).

## Overzicht van de drie Kerberos-risico's

| Risico | Kwetsbare configuratie in AD | Waarom gevaarlijk? | Belangrijkste mitigatie |
| --- | --- | --- | --- |
| **Kerberoasting** | Gewoon gebruikersaccount met een geregistreerde **SPN** (`ServicePrincipalName`) en een zwak/oud wachtwoord (vaak met RC4) | Elke domeingebruiker mag een Kerberos TGS-ticket voor een SPN aanvragen en offline het wachtwoord van het serviceaccount proberen te raden zonder lockout | Overstappen op **gMSA**; anders minimaal 25–30 tekens wachtwoord, **AES256** forceren en minimale rechten |
| **AS-REP Roasting** | Gebruikersaccount met vlag **Do not require Kerberos preauthentication** (`DoesNotRequirePreAuth = $true`) | Het KDC stuurt een versleuteld antwoord terug zonder dat de aanvrager zich eerst authenticeert; ook dit kan offline worden aangevallen | `DoesNotRequirePreAuth` uitzetten voor alle accounts en blootgestelde wachtwoorden direct roteren |
| **Unconstrained Delegation** | Member server of gebruikersaccount met `TrustedForDelegation = $true` (exclusief Domain Controllers) | De DC stuurt het volledige gebruikers-TGT mee naar die server; bij compromittering van de server kunnen aanvallers TGT's van ingelogde gebruikers en admins hergebruiken | Uitzetten en vervangen door **Constrained Delegation** of **RBCD**; admins in `Protected Users` / `AccountNotDelegated` |

## 1. Kerberoasting opsporen en verhelpen

### Auditen met PowerShell

Spoor alle gebruikersaccounts met een gekoppelde SPN op (exclusief het ingebouwde `krbtgt`-account) en controleer wachtwoordleeftijd, ondersteunde versleuteling en eventuele beheergroepen (alleen lezen):

```powershell safe
Get-ADUser -Filter { ServicePrincipalName -like '*' } -Properties ServicePrincipalName, Enabled, PasswordLastSet, 'msDS-SupportedEncryptionTypes', MemberOf |
    Where-Object { $_.SamAccountName -ne 'krbtgt' } |
    Select-Object SamAccountName, Enabled, PasswordLastSet,
        @{ Name = 'SPNCount'; Expression = { $_.ServicePrincipalName.Count } },
        @{ Name = 'EncTypes'; Expression = { $_.'msDS-SupportedEncryptionTypes' } },
        @{ Name = 'AdminGroepen'; Expression = { ($_.MemberOf | Where-Object { $_ -match 'Admin|Operators' }) -join '; ' } }
```

Let op de waarde van `msDS-SupportedEncryptionTypes`: is dit leeg (`0`) of bevat het nog RC4 (`0x4`), dan kan Kerberos terugvallen op zwakkere RC4-tickets. Gebruik onderstaande tabel om de bitmaskerwaarden en bijbehorende hex-codes uit Event ID `4768`/`4769` snel te herkennen:

| `msDS-SupportedEncryptionTypes` (decimaal) | Betekenis op AD-object | Ticket Encryption Type in Event `4769` | Beoordeling |
| --- | --- | --- | --- |
| Leeg / `0` of `4` (`0x4`) | RC4-HMAC toegestaan (of niet expliciet op AES gezet) | `0x17` (RC4-HMAC) | Zwak — verhoogd risico bij Kerberoasting |
| `8` (`0x8`) | Alleen AES128 | `0x11` (AES128-CTS-HMAC-SHA1-96) | Voldoende |
| `16` (`0x10`) | Alleen AES256 | `0x12` (AES256-CTS-HMAC-SHA1-96) | Sterk |
| `24` (`0x18`) | AES128 + AES256 | `0x11` of `0x12` | **Aanbevolen** voor brede compatibiliteit zonder RC4 |

### Mitigatie

1. **Migreer naar een gMSA** (*Group Managed Service Account*) zodra de applicatie dit ondersteunt (bijv. IIS, SQL Server, geplande taken). Active Directory roteert het 120-byte wachtwoord dan volledig automatisch.
2. **Kan de applicatie geen gMSA gebruiken?** Stel dan een uniek, willekeurig gegenereerd wachtwoord in van minimaal 25 tot 30 tekens, verwijder het account uit elke beheergroep (nooit `Domain Admins`!) en schakel AES-ondersteuning in:

```powershell change admin
# Alleen AES128 en AES256 toestaan op een getest serviceaccount (0x18 = 24):
Set-ADUser -Identity 'svc-sql-erp' -Replace @{ 'msDS-SupportedEncryptionTypes' = 24 }
```

3. **Ruim overbodige SPN's op**: als een oud gebruikersaccount niet langer als service draait, verwijder dan de SPN (bijvoorbeeld via `setspn -D <SPN> <account>` na controle met de applicatiebeheerder).

## 2. AS-REP Roasting opsporen en verhelpen

### Auditen met PowerShell

Controleer of er accounts in het domein zijn waarvoor Kerberos pre-authentication is uitgeschakeld (alleen lezen):

```powershell safe
Get-ADUser -Filter { DoesNotRequirePreAuth -eq $true } -Properties DoesNotRequirePreAuth, Enabled, LastLogonDate, Description |
    Select-Object SamAccountName, Enabled, DoesNotRequirePreAuth, LastLogonDate, Description
```

### Mitigatie

In een moderne Windows-omgeving hoort deze lijst **leeg** te zijn. Schakel de uitzondering uit zodra je bevestigd hebt dat er geen legitieme legacy-koppeling van afhankelijk is, en wijzig daarna het wachtwoord van het account (wijzigt AD-accountinstelling):

```powershell change admin
Set-ADAccountControl -Identity 'svc-legacy-app' -DoesNotRequirePreAuth $false
```

## 3. Onveilige Unconstrained Delegation opsporen en verhelpen

### Auditen met PowerShell

Domain Controllers (`PrimaryGroupID` `516`, of `521` voor RODC) hebben standaard delegatie nodig en vallen in Tier 0. Filter die eruit om alle risicovolle member servers en gebruikersaccounts te vinden (alleen lezen):

```powershell safe
# Member servers en werkstations met Unconstrained Delegation:
Get-ADComputer -Filter { TrustedForDelegation -eq $true -and PrimaryGroupID -ne 516 -and PrimaryGroupID -ne 521 } -Properties TrustedForDelegation, OperatingSystem, Enabled |
    Select-Object Name, Enabled, OperatingSystem, DistinguishedName

# Gebruikers- en serviceaccounts met Unconstrained Delegation:
Get-ADUser -Filter { TrustedForDelegation -eq $true } -Properties TrustedForDelegation, ServicePrincipalName, Enabled |
    Select-Object SamAccountName, Enabled, ServicePrincipalName

# Aanvullende audit: accounts/computers met Constrained Delegation en Protocol Transition:
Get-ADObject -Filter { msDS-AllowedToDelegateTo -like '*' } -Properties SamAccountName, ObjectClass, 'msDS-AllowedToDelegateTo', TrustedToAuthForDelegation |
    Select-Object SamAccountName, ObjectClass, TrustedToAuthForDelegation, 'msDS-AllowedToDelegateTo'
```

### Mitigatie

1. Onderzoek samen met de applicatiebeheerder of de server echt Kerberos-delegation nodig heeft (vaak is het ooit "voor de zekerheid" aangevinkt).
2. Schakel Unconstrained Delegation uit en vervang het waar nodig door **Constrained Delegation** (alleen naar expliciete doel-SPN's) of **Resource-Based Constrained Delegation (RBCD)**:

```powershell change admin
Set-ADAccountControl -Identity 'SRV-WEB01$' -TrustedForDelegation $false
```

3. Bescherm beheeraccounts aanvullend met `AccountNotDelegated = $true` en lidmaatschap van de groep `Protected Users`, zodat hun TGT nooit kan worden doorgestuurd.

> [!VERIFIEER] Het uitschakelen van RC4 (`msDS-SupportedEncryptionTypes`), `DoesNotRequirePreAuth` of `TrustedForDelegation` kan verouderde applicaties (zoals legacy IIS-intranetsites met dubbele hop naar SQL, of oude niet-Windows Kerberos-clients) verstoren. Stem elke wijziging eerst af met de applicatiebeheerder en test in een acceptatieomgeving of onderhoudsvenster.

## Detectie in Domain Controller-logboeken

Naast preventief harden wil je verdachte Kerberos-aanvragen herkennen in het Security-logboek van je Domain Controllers (vereist auditbeleid *Audit Kerberos Authentication Service* en *Audit Kerberos Service Ticket Operations*):

- **Event ID `4769`** (*A Kerberos service ticket was requested*): filter op **Ticket Encryption Type `0x17`** (RC4-HMAC) voor gebruikers-SPN's (zonder `$` op het einde van de servicenaam) of een plotselinge piek van tientallen TGS-aanvragen vanaf één werkstation in korte tijd.
- **Event ID `4768`** (*A Kerberos authentication ticket (TGT) was requested*): let op **Pre-Authentication Type `0`** (aanvraag zonder pre-authentication).

Snelle controle op recente RC4-service-tickets (`4769`) op een Domain Controller (alleen lezen):

```powershell safe admin
Get-WinEvent -FilterHashtable @{ LogName = 'Security'; Id = 4769; StartTime = (Get-Date).AddHours(-24) } -MaxEvents 200 -ErrorAction SilentlyContinue |
    Where-Object { $_.Message -match 'Ticket Encryption Type:\s+0x17' -and $_.Message -notmatch 'Service Name:\s+.*\$' } |
    Select-Object TimeCreated, Id, @{ Name = 'Samenvatting'; Expression = { ($_.Message -split "`n" | Select-String 'Account Name|Service Name|Client Address|Ticket Encryption Type') -join ' | ' } }
```

## Voorbeelduitvoer

Voorbeelduitvoer van de SPN-audit op gebruikersaccounts in `contoso.local`:

```text output
SamAccountName Enabled PasswordLastSet     SPNCount EncTypes AdminGroepen
-------------- ------- ---------------     -------- -------- ------------
svc-sql-erp       True 11-05-2022 10:12:44        2          CN=Domain Admins,CN=Users,DC=contoso,DC=local
svc-iis-portal    True 03-09-2026 08:30:10        1       24
```

Directe prioriteit is hier `svc-sql-erp`: het account heeft een wachtwoord uit 2022, geen expliciete AES-beperking (`EncTypes` leeg) én het is lid van `Domain Admins`.

## Veelvoorkomende fouten

- **Een serviceaccount met een SPN in `Domain Admins` laten staan.** Eén gekraakt TGS-ticket betekent dan direct volledige domeinovername.
- **Vergeten het wachtwoord te wijzigen nadat AES is aangezet of `DoesNotRequirePreAuth` is uitgezet.** Active Directory genereert de AES-sleutels pas nieuw bij de eerstvolgende wachtwoordwijziging (en een eerder blootgesteld wachtwoord moet sowieso worden geroteerd).
- **Domain Controllers per ongeluk aanpassen bij een delegation-audit.** Filter altijd `PrimaryGroupID -ne 516` en `PrimaryGroupID -ne 521` zodat je DC's niet aanraakt.
- **Alle 4769-events op `0x17` direct als incident behandelen zonder nulmeting.** Oude applicaties of verkeerd geconfigureerde serviceaccounts genereren soms legitiem RC4-verkeer; los eerst de eigen configuratie op zodat echte afwijkingen direct opvallen.

## Controle achteraf

1. Draai alle drie de auditcommando's opnieuw en controleer dat de lijsten voor `DoesNotRequirePreAuth` en niet-DC `TrustedForDelegation` leeg zijn.
2. Controleer dat resterende gebruikers-SPN's (waar gMSA niet mogelijk is) een lang wachtwoord, `msDS-SupportedEncryptionTypes = 24` (of `16`) en géén beheergroepen hebben.
3. Test de betrokken applicaties en controleer in het Security-logboek van de DC of nieuwe 4769-events voor die services nu versleutelingstype `0x12` (AES256) tonen.

---
id: windows-powershell-constrained-language-amsi-logging
title: PowerShell-beveiliging voor beheerders: ExecutionPolicy, Language Modes, AMSI, Logging en JEA
category: security
subcategory: Windows-security
description: Volledig overzicht van PowerShell-hardening op Windows: waarom ExecutionPolicy geen beveiligingsgrens is, Constrained Language Mode via WDAC/AppLocker, Module/Script Block/Transcription logging, AMSI en Just Enough Administration (JEA).
kind: reference
platform: Windows 10/11, Windows Server
difficulty: gemiddeld
tech: [Windows, Windows Server, PowerShell, AMSI, JEA, GPO]
tags: [powershell security, executionpolicy, constrained language mode, fulllanguage, clm, amsi, antimalware scan interface, module logging, script block logging, transcription, event 4103, event 4104, jea, just enough administration, psrc, pssc, powershell v2, wdac, applocker, gpo, hardening]
wp: [B1-K1-W3, B1-K2-W1, B1-K3-W1, P2-K2-W1]
related: [windows-powershell-scriptblock-logging-4104, applocker-wdac-toepassingsbeheer-concept, windows-auditbeleid-auditpol-4688, windows-eventlog-analyse-group-object, windows-gpo-security-baseline-hardening, cia-triad-least-privilege]
rights: Standaardgebruiker voor statuscontroles; Administrator- of GPO-rechten voor het uitschakelen van PowerShell v2, loggingbeleid en JEA-registratie
status: general
errorcodes: []
source: Microsoft Learn - About Execution Policies | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_execution_policies | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - About Language Modes | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_language_modes | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - Just Enough Administration (JEA) Overview | https://learn.microsoft.com/en-us/powershell/scripting/learn/remoting/jea/overview | official | niet live gecontroleerd (2026-12)
---
## Doel

PowerShell is onmisbaar voor modern Windows-beheer, maar vormt zonder beveiligingslagen ook een krachtig hulpmiddel voor misbruik (*living off the land*). In dit referentieartikel leer je waarom `ExecutionPolicy` geen harde blokkade is en hoe je PowerShell wél effectief beveiligt met **Constrained Language Mode**, het uitschakelen van **PowerShell v2**, de drie **logginglagen**, **AMSI** en **Just Enough Administration (JEA)**.

## Wanneer gebruik je dit?

- Bij het opstellen van een hardening-standaard voor Windows 10/11-werkstations en Windows-servers.
- Wanneer je moet uitleggen waarom `Set-ExecutionPolicy Restricted` alleen onvoldoende is als beveiligingsmaatregel.
- Als je servicedesk- of applicatiebeheerders afgebakende PowerShell-taken wilt geven zonder ze lokale Administrator-rechten te verlenen.

## Waarom `ExecutionPolicy` geen beveiligingsgrens is

De PowerShell **ExecutionPolicy** (`Restricted`, `RemoteSigned`, `AllSigned`, `Unrestricted`, `Bypass`) is ontworpen als **veiligheidsgordel** om te voorkomen dat een gebruiker per ongeluk een onbekend `.ps1`-script start. Het is bewust géén *security boundary*:

- Een gebruiker kan zonder beheerrechten direct starten met `powershell.exe -ExecutionPolicy Bypass -File script.ps1` (tenzij via GPO vastgezet, maar zelfs dan werken andere routes).
- Code kan rechtstreeks in een interactieve sessie worden geplakt, via `-Command` of `-EncodedCommand` worden meegegeven, of via pijplijnen worden ingelezen.

Gebruik `AllSigned` of `RemoteSigned` dus gerust als nette beheerhygiëne voor eigen scripts, maar bouw je echte verdediging op **toepassingsbeheer (WDAC/AppLocker)**, **Constrained Language Mode**, **AMSI** en **logging**.

## Language Modes: `FullLanguage` versus `ConstrainedLanguage`

PowerShell kent verschillende taalmodi. De twee belangrijkste voor beveiliging zijn:

| Language Mode | Wat mag er wel? | Wat wordt beperkt? |
| --- | --- | --- |
| **`FullLanguage`** | Alle cmdlets, willekeurige .NET-klassen, COM-objecten, `Add-Type` (C# in geheugen) en directe Windows API-aanroepen | Niets (standaardmodus zonder beleid) |
| **`ConstrainedLanguage`** (CLM) | Goedgekeurde PowerShell-kerncmdlets, basisdatatypes en standaardbeheermodules | Blokkeert willekeurige .NET-types, `Add-Type`, COM-objecten en directe Win32 API-aanroepen die veel bij fileless aanvallen worden gebruikt |
| **`NoLanguage`** | Alleen expliciet toegestane cmdlets (geen variabelen, geen scriptblokken) | Gebruikt in strakke **JEA**-eindpunten |

### Hoe dwing je `ConstrainedLanguage` veilig af?

Schakel **Windows Defender Application Control (WDAC / App Control for Business)** of **AppLocker** (met scriptregels in *Enforce*-modus) in. Zodra een goedgekeurd toepassingsbeleid actief is, schakelt PowerShell automatisch over naar `ConstrainedLanguage` voor onbekende scripts en gebruikerssessies, terwijl door de organisatie ondertekende beheerscripts of goedgekeurde systeempaden wél in `FullLanguage` blijven werken.

> [!WAARSCHUWING] Verwijder altijd de verouderde **PowerShell 2.0-engine** op Windows-systemen. Een aanvaller kan anders met `powershell.exe -Version 2` terugschakelen naar PowerShell 2.0, waarin géén Constrained Language Mode, géén AMSI en géén Script Block Logging bestaan.

## Overzicht van de drie PowerShell-logginglagen

Windows PowerShell 5.1 ondersteunt drie aanvullende loggingmechanismen die je via GPO aanzet onder `Computer Configuration\Policies\Administrative Templates\Windows Components\Windows PowerShell`:

| Logginglaag | GPO-instelling | Waar wordt het opgeslagen? | Wat levert het op? |
| --- | --- | --- | --- |
| **Module Logging** | `Turn on Module Logging` (modules bijv. `*` of `ActiveDirectory`) | Event Log `Microsoft-Windows-PowerShell/Operational` (**Event ID `4103`**) | Logt pijplijnuitvoering, aangeroepen cmdlets en parameters van geselecteerde modules |
| **Script Block Logging** | `Turn on PowerShell Script Block Logging` | Event Log `Microsoft-Windows-PowerShell/Operational` (**Event ID `4104`**) | Logt volledige scriptcode op het moment van uitvoering, **inclusief gedeobfusceerde code** (zie ook het aparte 4104-artikel) |
| **Transcription** | `Turn on PowerShell Transcription` | Tekstbestanden in een ingestelde lokale of centrale map | Volledig tekstverslag van elke sessie (tijdstip, gebruiker, ingevoerde commando's én uitvoer) |

> [!LET OP] Beveilig de uitvoermap van **PowerShell Transcription** met strikte NTFS- en sharerechten (bijvoorbeeld *write/create* voor computers/gebruikers en *read* uitsluitend voor het security- of beheerteam). Transcripts kunnen gevoelige schermuitvoer bevatten en mogen nooit door gewone gebruikers op elkaars sessies worden meegelezen.

> [!VERIFIEER] Bovenstaande GPO-paden gelden voor Windows PowerShell 5.1 (`powershell.exe`). Gebruik je op beheerwerkstations of servers ook **PowerShell 7+** (`pwsh.exe`), dan moet je aparte ADMX-sjablonen voor PowerShell 7 laden of `powershell.config.json` configureren om Script Block Logging en Transcription ook voor versie 7 af te dwingen.

## Rol van AMSI (Antimalware Scan Interface)

**AMSI** is een gestandaardiseerde beveiligingsinterface in Windows die scripting-engines (PowerShell, VBScript, JScript, .NET en Office-macro's) rechtstreeks koppelt aan de geïnstalleerde antivirus- of EDR-oplossing (zoals Microsoft Defender).

Zelfs wanneer een kwaadaardig script zwaar geobfusceerd is, vanaf internet wordt gedownload in het geheugen of in stukjes wordt opgebouwd zonder bestand op schijf, geeft PowerShell de uiteindelijke, uitpakte tekst **vlak vóór uitvoering** door aan AMSI. Herkent Defender of de EDR het patroon, dan wordt de uitvoering direct geblokkeerd met de melding dat het script kwaadaardige inhoud bevat. In combinatie met **Constrained Language Mode** is het bovendien veel moeilijker voor scripts om AMSI vanuit PowerShell te verstoren.

## Principe van Just Enough Administration (JEA)

Met **Just Enough Administration (JEA)** pas je *least privilege* toe op PowerShell Remoting (WinRM). In plaats van een beheerder lid te maken van lokale `Administrators` op een server, verbindt deze met een eigen JEA-eindpunt dat:

1. Alleen specifieke cmdlets, parameters en toegestane parameterwaarden aanbiedt — vastgelegd in een **Role Capability File (`.psrc`)**.
2. Bepaalt welke AD-groep welke rol krijgt en de sessie onder een tijdelijk **Virtual Account** (`RunAsVirtualAccount = $true`) met `LanguageMode = 'NoLanguage'` uitvoert — vastgelegd in een **Session Configuration File (`.pssc`)**.
3. Automatisch elke handeling vastlegt in een transcript-map voor volledige traceerbaarheid.

Een servicedeskmedewerker kan zo bijvoorbeeld wél `Restart-Service -Name Spooler` op `SRV-PRINT01` uitvoeren, maar kan geen enkele andere service stoppen, geen bestanden lezen en geen willekeurige scripts draaien.

## Praktische commando's voor controle en verharding

Controleer de huidige `ExecutionPolicy`, `LanguageMode`, PowerShell-versie en of PowerShell v2 nog actief is (alleen lezen):

```powershell safe
Get-ExecutionPolicy -List
$ExecutionContext.SessionState.LanguageMode
$PSVersionTable.PSVersion
Get-WindowsOptionalFeature -Online -FeatureName MicrosoftWindowsPowerShellV2Root | Select-Object FeatureName, State
```

Controleer of Module Logging, Script Block Logging en Transcription via GPO/register zijn ingeschakeld (alleen lezen):

```powershell safe
$psPolicyBase = "HKLM:\SOFTWARE\Policies\Microsoft\Windows\PowerShell"
Get-ChildItem -Path $psPolicyBase -Recurse -ErrorAction SilentlyContinue |
    ForEach-Object { Get-ItemProperty -Path $_.PSPath } |
    Select-Object PSChildName, EnableModuleLogging, EnableScriptBlockLogging, EnableTranscripting, OutputDirectory
```

Schakel de verouderde PowerShell 2.0-engine uit op Windows 10/11 of Windows Server (wijzigt Windows-onderdelen):

```powershell change admin
Disable-WindowsOptionalFeature -Online -FeatureName MicrosoftWindowsPowerShellV2Root -NoRestart
```

Bekijk geregistreerde PowerShell Remoting- en JEA-eindpunten op een server (alleen lezen):

```powershell safe admin
Get-PSSessionConfiguration | Select-Object Name, Permission, RunAsVirtualAccount, LanguageMode
```

Voorbeeld van het opzetten van de basisbestanden voor een JEA-rol (`PrintBeheer`) die uitsluitend de Print Spooler mag herstarten (wijzigt bestanden op de server):

```powershell change admin
# 1. Role Capability-bestand maken (beperkt tot één service op één cmdlet):
New-PSRoleCapabilityFile -Path "C:\Program Files\WindowsPowerShell\Modules\JEA-Print\RoleCapabilities\PrintBeheer.psrc" `
    -VisibleCmdlets @{ Name = 'Restart-Service'; Parameters = @{ Name = 'Name'; ValidateSet = 'Spooler' } }, 'Get-Service'

# 2. Session Configuration-bestand maken met Virtual Account en transcription:
New-PSSessionConfigurationFile -Path "C:\Temp\PrintBeheer.pssc" `
    -SessionType RestrictedRemoteServer `
    -RunAsVirtualAccount `
    -TranscriptDirectory "C:\ProgramData\JEATranscripts" `
    -RoleDefinitions @{ 'CONTOSO\GRP-Servicedesk-Print' = @{ RoleCapabilities = 'PrintBeheer' } }
```

Na controle van het `.pssc`-bestand registreer je het eindpunt met `Register-PSSessionConfiguration -Name 'PrintBeheer' -Path 'C:\Temp\PrintBeheer.pssc'`.

## Voorbeelduitvoer

Voorbeelduitvoer van de statuscontrole op een gehard werkstation (`WS-PILOT01`):

```text output
        Scope ExecutionPolicy
        ----- ---------------
MachinePolicy       AllSigned
   UserPolicy       Undefined
      Process       Undefined
  CurrentUser       Undefined
 LocalMachine       Undefined

ConstrainedLanguage

Major  Minor  Build  Revision
-----  -----  -----  --------
5      1      22621  4391

FeatureName                     State
-----------                     -----
MicrosoftWindowsPowerShellV2Root Disabled
```

## Veelvoorkomende fouten

- **Alleen `ExecutionPolicy` instellen en denken dat PowerShell veilig is.** Zonder WDAC/AppLocker (voor CLM), AMSI en logging is `ExecutionPolicy` triviaal te omzeilen.
- **PowerShell v2 laten staan.** Zelfs met perfecte logging op versie 5.1 biedt PowerShell v2 een blinde vlek zonder 4104-events of AMSI.
- **`ConstrainedLanguage` activeren zonder beheerscripts te ondertekenen.** Interne beheer- en logonscripts falen als ze niet zijn ondertekend met een intern code-signing-certificaat of niet in een vertrouwde map staan.
- **Eventlog-grootte niet verhogen bij Script Block Logging.** Bij intensief scriptgebruik overschrijft een standaardlog van enkele MB's zichzelf snel; vergroot `Microsoft-Windows-PowerShell/Operational` en stuur events door naar een centrale logserver of SIEM.

## Controle achteraf

1. Controleer dat `MicrosoftWindowsPowerShellV2Root` op `Disabled` staat en dat `powershell.exe -Version 2` niet meer start.
2. Verifieer op een pilot-werkstation met `$ExecutionContext.SessionState.LanguageMode` dat gewone gebruikerssessies in `ConstrainedLanguage` draaien en goedgekeurde ondertekende beheerscripts in `FullLanguage`.
3. Voer een onschuldig testcommando uit en controleer of Event ID `4104` (Script Block Logging) en Event ID `4103` (Module Logging) in `Microsoft-Windows-PowerShell/Operational` verschijnen.
4. Test een JEA-eindpunt met een niet-beheeraccount (`Enter-PSSession -ComputerName SRV-PRINT01 -ConfigurationName PrintBeheer`) en verifieer dat alleen het toegestane commando werkt en een transcript wordt weggeschreven.

---
id: windows-gpo-security-baseline-hardening
title: Windows Security Baselines uitrollen en testen via GPO
category: security
subcategory: Windows-security
description: Praktische werkwijze om Microsoft Security Baselines met Policy Analyzer, LGPO en GPMC via Group Policy uit te rollen, inclusief een concrete baseline-checklist en veilig testen in een pilot-OU met gpresult.
kind: procedure
platform: Windows 10/11, Windows Server 2016/2019/2022/2025
difficulty: gemiddeld
tech: [Windows, Windows Server, GPO, Security Compliance Toolkit, PowerShell]
tags: [security baseline, microsoft security baseline, security compliance toolkit, sct, policy analyzer, lgpo, gpo, group policy, import-gpo, new-gplink, gpresult, gpupdate, account lockout, auditbeleid, rdp, nla, winrm, usb opslag, pilot-ou, hardening]
wp: [B1-K1-W3, B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [cis-benchmarks-security-baselines, gpo-ontwerp-ou-structuur-richtlijnen, gpo-beheer-powershell, gpo-troubleshooting-loopback-wmi-filters, windows-auditbeleid-auditpol-4688, windows-smb-signing-encryptie-ntlm-hardening]
rights: Domain Admin- of gedelegeerde Group Policy-rechten voor GPO-import en koppeling; lokale Administrator-rechten voor LGPO en gpresult /scope computer
status: practice
errorcodes: []
source: Microsoft Learn - Microsoft Security Compliance Toolkit 1.0 | https://learn.microsoft.com/en-us/windows/security/operating-system-security/device-management/windows-security-configuration-framework/windows-security-baselines | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - gpresult command reference | https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/gpresult | official | niet live gecontroleerd (2026-12)
---
## Doel

Een standaard Windows-installatie is afgestemd op brede compatibiliteit, niet op maximale veiligheid. Met **Microsoft Security Baselines** hoef je niet honderden losse GPO-instellingen zelf uit te zoeken. In deze procedure leer je hoe je met de **Security Compliance Toolkit (SCT)** — specifiek **Policy Analyzer** en **LGPO** — een baseline vergelijkt, aanpast, uitrolt op een **pilot-OU** en de werking aantoonbaar verifieert met `gpresult`.

## Wanneer gebruik je dit?

- Bij het opzetten of aanscherpen van een centrale beveiligingsstandaard voor Windows 10/11-werkplekken en Windows-servers.
- Wanneer je bestaande (historisch gegroeide) GPO's wilt vergelijken met de actuele aanbevelingen van Microsoft.
- Bij het documenteren en verantwoorden van bewuste afwijkingen (uitzonderingen) voor een audit of examenopdracht.

## Wat zijn Microsoft Security Baselines, Policy Analyzer en LGPO?

Microsoft bundelt zijn aanbevolen beveiligingsinstellingen per Windows-versie (bijvoorbeeld Windows 11, Windows Server 2022/2025, Edge en Microsoft 365 Apps) gratis in de **Microsoft Security Compliance Toolkit (SCT)**:

- **Baseline GPO-back-ups**: kant-en-klare GPO-exportmappen, gesplitst per rol (zoals *Domain Controllers*, *Member Servers* en *Workstations*), plus bijbehorende `.admx`/`.adml`-sjablonen en documentatiespreadsheets.
- **Policy Analyzer**: grafische tool waarmee je jouw huidige productie-GPO's naast de Microsoft Security Baseline legt. Je ziet in één oogopslag conflicten, afwijkende waarden en ontbrekende instellingen, en kunt rapporten exporteren voor change-documentatie.
- **LGPO.exe** (*Local Group Policy Object utility*): opdrachtregeltool om lokale GPO-back-ups te maken, baseline-GPO's toe te passen op **standalone servers** (zonder AD) en binaire `Registry.pol`-bestanden leesbaar te maken.

> [!VERIFIEER] De exacte GPO-back-upnamen, beschikbare instellingen en meegeleverde ADMX-bestanden wijzigen per Windows-release (zoals Windows 11 22H2/23H2/24H2 en Windows Server 2022/2025). Kopieer vóór het importeren altijd eerst de nieuwste `.admx`- en `.adml`-bestanden uit de baseline-map naar de GPO Central Store (`\\contoso.local\SYSVOL\contoso.local\Policies\PolicyDefinitions`) zodat alle instellingen leesbaar zijn in GPMC.

## Praktische Windows Baseline-checklist

Controleer of onderstaande zes kernonderdelen bewust zijn meegenomen en getest in jouw baseline-ontwerp:

| Onderdeel | Concrete GPO-instelling / maatregel | Aandachtspunt voor de praktijk |
| --- | --- | --- |
| **Account Lockout** | `Account lockout threshold` (bijv. 10 pogingen), duur `15` min, reset-teller `15` min | Domeinwachtwoord- en lockoutbeleid stel je in op domeinniveau (*Default Domain Policy*) of fijnmaziger via **Fine-Grained Password Policies (PSO)** |
| **Geavanceerd auditbeleid** | `Audit: Force audit policy subcategory settings...` = **Enabled** + subcategorieën (Logon, Account Management, Process Creation met command-line, Policy Change) | Zonder de *Force override*-instelling kunnen oude hoofdcategorieën subcategorieën overschrijven |
| **RDP en NLA** | `Require user authentication for remote connections by using Network Level Authentication` = **Enabled**; `Set client connection encryption level` = **High**; `Do not allow passwords to be saved` = **Enabled** | NLA vereist authenticatie vóórdat een grafische RDP-sessie wordt opgebouwd; beperk RDP ook via Windows Firewall |
| **WinRM-hardening** | Voor zowel WinRM Client als WinRM Service: `Allow unencrypted traffic` = **Disabled**, `Allow Basic authentication` = **Disabled** | Gebruik Kerberos in AD of HTTPS met certificaat; controleer of beheer- of monitoringtools geen Basic/HTTP WinRM gebruiken |
| **USB-opslagbeperking** | `Computer Configuration\Policies\Administrative Templates\System\Removable Storage Access`: `Removable Disks: Deny execute access` (of `Deny all access` / BitLocker To Go afdwingen) | Inventariseer vooraf legitieme USB-behoeften (bijv. meetapparatuur of installatiemedia voor beheerders) en regel uitzonderingen via een aparte groep of OU |
| **Guest & ingebouwde Admin** | `Accounts: Guest account status` = **Disabled**; `Accounts: Rename administrator account` naar een niet-voorspelbare naam | Hernoemen alleen is een kleine drempel (de SID eindigt altijd op `-500`); combineer dit altijd met **Windows LAPS** voor unieke lokale wachtwoorden |

## Stapsgewijze uitrol: van vergelijking tot pilot-OU

### Stap 1: Vergelijk eerst met Policy Analyzer (of back-up met LGPO)

1. Maak op een beheerserver een back-up van je bestaande GPO's voordat je iets wijzigt (`Backup-GPO -All -Path "C:\GPOBackup"`).
2. Laad zowel je bestaande GPO-back-up als de gedownloade Microsoft Security Baseline in **Policy Analyzer** en kies *View / Compare*.
3. Noteer alle conflicten met bestaande bedrijfsinstellingen (bijv. een applicatie die nog specifieke WinRM- of USB-toegang nodig heeft) en leg bewuste uitzonderingen schriftelijk vast.

Op een **standalone server** (zonder domein) maak je eerst een lokale back-up en inspecteer of importeer je de baseline met `LGPO.exe`:

```cmd safe admin
LGPO.exe /parse /m C:\Baselines\WinServer2022\GPOs\Registry.pol > C:\Temp\baseline-review.txt
```

```cmd change admin
LGPO.exe /b C:\Backup\LocalGPO-VoorBaseline
LGPO.exe /g C:\Baselines\WinServer2022\GPOs
```

### Stap 2: Importeer de baseline als nieuwe GPO in AD en koppel aan een pilot-OU

Bewerk voor een volledige security baseline **nooit** rechtstreeks de `Default Domain Policy` of `Default Domain Controllers Policy`. Importeer de baseline altijd in een nieuwe, duidelijk benoemde GPO en koppel die eerst aan een aparte pilot-OU.

Bestaande baseline-GPO's inventariseren (alleen lezen):

```powershell safe
Get-GPO -All | Where-Object { $_.DisplayName -like 'SEC-Baseline*' } |
    Select-Object DisplayName, GpoStatus, CreationTime, ModificationTime
```

De gedownloade GPO-back-up importeren in een nieuwe pilot-GPO en koppelen aan de pilot-OU (wijzigt Active Directory GPO's):

```powershell change admin
Import-GPO -BackupGpoName "MSFT Windows 11 v23H2 - Computer" `
    -TargetName "SEC-Baseline-Win11-Pilot" `
    -Path "C:\Baselines\Win11\GPOs" `
    -CreateIfNeeded

New-GPLink -Name "SEC-Baseline-Win11-Pilot" `
    -Target "OU=Pilot-Baseline,OU=Werkstations,DC=contoso,DC=local"
```

> [!TIP] Werk gefaseerd in uitrolringen: eerst IT-testmachines (Ring 0, 1 week), daarna een kleine pilotgroep van representatieve eindgebruikers en applicatiebeheerders (Ring 1, 1–2 weken), en pas na nul blokkerende incidenten brede uitrol per afdeling (Ring 2). Houd bewuste afwijkingen bij voorkeur in een aparte uitzonderings-GPO (bijv. `SEC-Baseline-Uitzonderingen-Win11`) met een hogere koppelvolgorde, zodat je de originele Microsoft-baseline bij een nieuwe Windows-versie schoon kunt vervangen zonder al je maatwerk kwijt te raken.

### Stap 3: Ververs beleid op de pilotmachine en controleer met `gpresult` en PowerShell

Ververs op een testwerkstation in de pilot-OU het groepsbeleid (wijzigt actief beleid op de client):

```cmd change admin
gpupdate /force
```

Controleer welke computer-GPO's daadwerkelijk zijn toegepast en maak een volledig HTML-rapport (*Resultant Set of Policy* / RSoP) voor controle en bewijsvoering (alleen lezen):

```cmd safe admin
gpresult /r /scope computer
gpresult /h C:\Temp\gpresult-pilot.html
```

Verifieer op de pilotmachine rechtstreeks enkele kerninstellingen uit de baseline-checklist (RDP NLA, WinRM-verharding, lokale ingebouwde accounts en actief auditbeleid) (alleen lezen):

```powershell safe admin
# RDP NLA controleren (1 = NLA verplicht):
Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\Terminal Server\WinStations\RDP-Tcp" -Name UserAuthentication

# WinRM-service controleren (AllowUnencrypted en Basic horen False te zijn):
Get-Item -Path WSMan:\localhost\Service\AllowUnencrypted, WSMan:\localhost\Service\Auth\Basic -ErrorAction SilentlyContinue |
    Select-Object Name, Value

# Status van lokale ingebouwde accounts (SID -500 en -501):
Get-LocalUser | Select-Object Name, Enabled, SID

# Huidig geavanceerd auditbeleid bekijken:
auditpol /get /category:"Account Logon","Logon/Logoff","Detailed Tracking"
```

## Voorbeelduitvoer

Voorbeelduitvoer van `gpresult /r /scope computer` op pilotwerkstation `WS-PILOT01`:

```text output
COMPUTER SETTINGS
------------------
    CN=WS-PILOT01,OU=Pilot-Baseline,OU=Werkstations,DC=contoso,DC=local
    Last time Group Policy was applied: 01-12-2026 at 10:22:15
    Group Policy was applied from:      SRV-DC01.contoso.local

    Applied Group Policy Objects
    -----------------------------
        Default Domain Policy
        SEC-Baseline-Win11-Pilot

    The following GPOs were not applied because they were filtered out
    -------------------------------------------------------------------
        Local Group Policy
            Filtering:  Not Applied (Empty)
```

In het HTML-rapport (`C:\Temp\gpresult-pilot.html`) controleer je onder *Computer Details -> Settings* bovendien per individuele beveiligingsinstelling welke GPO uiteindelijk heeft "gewonnen" (*Winning GPO*).

## Veelvoorkomende fouten

- **De volledige security baseline direct importeren in de `Default Domain Policy`.** Daarmee gelden werkplek- of serverinstellingen plotseling ook voor Domain Controllers, wat replicatie, aanmelden of beheer kan verstoren.
- **Vergeten ADMX-bestanden bij te werken in de Central Store.** Instellingen uit een nieuwere Windows-baseline verschijnen dan als *Extra Registry Settings* zonder uitleg, wat onderhoud en troubleshooting lastig maakt.
- **Testen op een lege, schone VM zonder bedrijfsapplicaties.** Een baseline slaagt bijna altijd op een lege Windows-installatie; pas op machines met echte ERP-, print-, scan-, VPN- en beheertools merk je of een instelling knelt.
- **`gpresult /r` zonder adminrechten uitvoeren voor computerbeleid.** Zonder verhoogde prompt zie je alleen gebruikers-GPO's en mis je het volledige computerbeleid waar de meeste security-instellingen in zitten.

## Controle achteraf

1. Open het gegenereerde rapport `C:\Temp\gpresult-pilot.html` en controleer dat `SEC-Baseline-Win11-Pilot` de *Winning GPO* is voor de gewenste instellingen (NLA, WinRM, auditbeleid, SMB Signing, USB-beleid).
2. Controleer op de pilotmachine `Microsoft-Windows-GroupPolicy/Operational` op fouten tijdens het verwerken van het beleid.
3. Doorloop een vaste functionele testlijst met pilotgebruikers (aanmelden, netwerkshares, printen/scannen, RDP, WinRM/monitoring, USB-beleid en bedrijfsapplicaties) voordat je de GPO koppelt aan productie-OU's.

---
id: windows-smartscreen-exploit-protection-tamper
title: Endpoint-bescherming in Windows 10/11: SmartScreen, Controlled Folder Access, Exploit Protection en Tamper Protection
category: security
subcategory: Windows-security
description: Ingebouwde endpoint-beveiligingslagen in Windows 10/11 en Windows Server inrichten en controleren: Microsoft Defender SmartScreen, Controlled Folder Access (ransomwarebescherming), Exploit Protection (DEP/ASLR/CFG) en Tamper Protection.
kind: procedure
platform: Windows 10/11, Windows Server
difficulty: gemiddeld
tech: [Windows, Windows Defender, SmartScreen, Exploit Protection, PowerShell]
tags: [microsoft defender, smartscreen, controlled folder access, cfa, ransomwarebescherming, get-mppreference, set-mppreference, add-mppreference, exploit protection, get-processmitigation, set-processmitigation, dep, aslr, cfg, sehop, tamper protection, get-mpcomputerstatus, istamperprotected, event 1123, event 1124, endpoint security]
wp: [B1-K1-W3, B1-K2-W1, B1-K3-W1, P2-K2-W1]
related: [windows-defender-mpcomputerstatus, windows-defender-scan-update-cmdlets, microsoft-defender-asr-regels-uitrol, edr-xdr-antivirus-detectie, malware-ransomware-incident-procedure, windows-gpo-security-baseline-hardening]
rights: Standaardgebruiker voor meeste leescontroles; lokale Administrator-rechten voor PowerShell-wijzigingen; Intune/Defender-rechten voor centraal beheer van Tamper Protection
status: practice
errorcodes: []
source: Microsoft Learn - Protect important folders with controlled folder access | https://learn.microsoft.com/en-us/defender-endpoint/controlled-folders | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - Protect devices from exploits (Exploit protection) | https://learn.microsoft.com/en-us/defender-endpoint/exploit-protection | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - Prevent changes to security settings with tamper protection | https://learn.microsoft.com/en-us/defender-endpoint/prevent-changes-to-security-settings-with-tamper-protection | official | niet live gecontroleerd (2026-12)
---
## Doel

Moderne endpointbeveiliging leunt niet alleen op antivirus-handtekeningen. Windows 10/11 bevat vier sterke ingebouwde verdedigingslagen die phishing, ransomware, geheugenexploits en het saboteren van je eigen beveiliging tegengaan: **SmartScreen**, **Controlled Folder Access**, **Exploit Protection** en **Tamper Protection**. In dit artikel leer je hoe ze werken, hoe je ze controleert met PowerShell en hoe je ze zonder verstoring voor gebruikers uitrolt.

## Wanneer gebruik je dit?

- Bij het verharden van Windows 10/11-werkstations (en waar ondersteund Windows Server).
- Als verdediging in de diepte (*defense in depth*) tegen ransomware en browser-/document-exploits.
- Wanneer een wijziging via `Set-MpPreference` onverwacht wordt geweigerd en je wilt begrijpen hoe Tamper Protection daarbij werkt.

## Overzicht van de vier endpoint-beschermingslagen

| Laag | Beschermt tegen | Hoe het werkt | Beheer / uitrol |
| --- | --- | --- | --- |
| **Microsoft Defender SmartScreen** | Phishingwebsites, malafide downloads en onbekende executables | Reputatiecontrole in Windows Verkenner (op *Mark-of-the-Web*-bestanden) en in Microsoft Edge | GPO (`File Explorer` en `Microsoft Edge`) of Intune |
| **Controlled Folder Access (CFA)** | Ransomware die gebruikersbestanden versleutelt of aanpast | Staat alleen vertrouwde apps toe om te schrijven in beschermde mappen (zoals Documenten en Bureaublad) | PowerShell (`Set-MpPreference`), GPO of Intune (altijd starten in `AuditMode`!) |
| **Exploit Protection** | Geheugenmisbruik (buffer overflows, ROP-chains, code-injectie) | Past geheugen- en procesmitigaties zoals **DEP**, **ASLR** en **CFG** toe op systeem- en appniveau | PowerShell (`Get-ProcessMitigation` / XML-export), GPO of Intune |
| **Tamper Protection** | Malware of ongeautoriseerde admins die Defender uitschakelen | Blokkeert wijzigingen aan kerninstellingen van Defender via register, PowerShell of lokale GPO | Windows Security-app (standalone) of centraal via **Intune / Defender for Endpoint** |

## 1. Microsoft Defender SmartScreen

SmartScreen waarschuwt gebruikers wanneer zij een gedownload programma met onbekende of slechte reputatie willen starten of een bekende phishingsite openen.

Controleer via het register of SmartScreen beleidsmatig is afgedwongen (alleen lezen):

```powershell safe
Get-ItemProperty -Path "HKLM:\SOFTWARE\Policies\Microsoft\Windows\System" -Name EnableSmartScreen, ShellSmartScreenLevel -ErrorAction SilentlyContinue
```

Aanbevolen GPO-instelling onder `Computer Configuration\Policies\Administrative Templates\Windows Components\File Explorer`:

- `Configure Windows Defender SmartScreen` -> **Enabled** met niveau **Warn and prevent bypass** (`ShellSmartScreenLevel = Block`), zodat gebruikers een geblokkeerde onbekende download niet zomaar zelf met één klik kunnen omzeilen.

## 2. Controlled Folder Access (ransomwarebescherming voor mappen)

Controlled Folder Access (CFA) vereist dat Microsoft Defender Real-time Protection actief is. Omdat ook legitieme bedrijfsapplicaties of eigen scripts soms in beschermde mappen schrijven, rol je CFA **altijd eerst in auditmodus** uit.

Controleer de huidige CFA-status, beschermde mappen en toegestane applicaties (alleen lezen):

```powershell safe
Get-MpPreference |
    Select-Object EnableControlledFolderAccess, ControlledFolderAccessProtectedFolders, ControlledFolderAccessAllowedApplications
```

De numerieke statuswaarden van `EnableControlledFolderAccess` zijn: `0` = Disabled, `1` = Enabled (blokkeren), `2` = AuditMode (alleen loggen).

Configureer CFA eerst in auditmodus, voeg een extra map en een legitieme bedrijfsapplicatie toe, en zet pas na de auditperiode om naar actief blokkeren (wijzigt Defender-instellingen):

```powershell change admin
# Stap 1: starten in auditmodus
Set-MpPreference -EnableControlledFolderAccess AuditMode

# Optioneel: extra map beschermen en bekende bedrijfsapp toestaan
Add-MpPreference -ControlledFolderAccessProtectedFolders "D:\Projectdata"
Add-MpPreference -ControlledFolderAccessAllowedApplications "C:\Program Files\ContosoApp\app.exe"

# Stap 2 (pas na beoordelen van audit-events!): actief blokkeren
Set-MpPreference -EnableControlledFolderAccess Enabled
```

Controleer CFA-meldingen in het Defender-logboek (`Event ID 1124` = audit, `Event ID 1123` = daadwerkelijk geblokkeerd) (alleen lezen):

```powershell safe
Get-WinEvent -FilterHashtable @{ LogName = 'Microsoft-Windows-Windows Defender/Operational'; Id = 1123, 1124 } -MaxEvents 20 -ErrorAction SilentlyContinue |
    Select-Object TimeCreated, Id, Message
```

## 3. Exploit Protection (DEP, ASLR, CFG)

Exploit Protection (de ingebouwde opvolger van EMET) verhardt processen tegen kwetsbaarheden in geheugenbeheer, zelfs wanneer er nog geen beveiligingspatch beschikbaar is:

| Mitigatie | Betekenis | Beschermingseffect |
| --- | --- | --- |
| **DEP** (*Data Execution Prevention*) | Markeer datageheugen als niet-uitvoerbaar | Voorkomt dat ingespoten shellcode in datapagina's (heap/stack) kan worden uitgevoerd |
| **ASLR** (*Address Space Layout Randomization*) | Willekeurige geheugenadressen voor binaries en DLL's | Maakt vaste geheugenadressen in exploits onbruikbaar (*Bottom-up* en *Mandatory ASLR*) |
| **CFG** (*Control Flow Guard*) | Controleert indirecte functiesprongen in programmabestanden | Blokkeert pogingen om de uitvoeringsstroom om te leiden naar ongeautoriseerde code |
| **SEHOP** & **ValidateHeapIntegrity** | Controle op foutafhandeling en heap-integriteit | Stopt een proces direct wanneer geheugenstructuren corrupt of gemanipuleerd blijken |

Controleer de systeem- en applicatiemitigaties met PowerShell (alleen lezen):

```powershell safe
Get-ProcessMitigation -System
Get-ProcessMitigation -Name winword.exe
```

Exporteer een geteste configuratie naar XML om die centraal via GPO uit te rollen onder `Computer Configuration\Policies\Administrative Templates\Windows Components\Windows Defender Exploit Guard\Exploit Protection\Use a common set of exploit protection settings` (alleen lezen van configuratie, schrijft XML-bestand):

```powershell change
Get-ProcessMitigation -RegistryConfigFilePath "C:\Temp\exploit-protection-export.xml"
```

> [!VERIFIEER] Zet **Mandatory ASLR** op systeemniveau niet blind aan zonder applicatietest: oudere 32-bits programma's die zonder `/DYNAMICBASE` zijn gecompileerd kunnen daardoor crashen. Pas strengere mitigaties liever gericht per kwetsbare applicatie toe (browsers, Office, PDF-lezers) via een getest XML-profiel.

## 4. Tamper Protection

**Tamper Protection** voorkomt dat ransomware, scripts of zelfs lokale beheerders belangrijke Defender-functies (zoals Real-time Protection, Behavior Monitoring en Cloud-delivered Protection) stilzwijgend kunnen uitschakelen via PowerShell, het register of lokale GPO.

Controleer de actuele status en bron van Tamper Protection (alleen lezen):

```powershell safe
Get-MpComputerStatus |
    Select-Object IsTamperProtected, TamperProtectionSource, RealTimeProtectionEnabled, BehaviorMonitorEnabled, IoavProtectionEnabled
```

Belangrijke kenmerken voor beheerders:

- Als `IsTamperProtected` op `True` staat, negeert of weigert Windows bewust pogingen via `Set-MpPreference`, registeraanpassingen of klassieke on-premises GPO om beschermde Defender-kerninstellingen uit te zetten.
- Op een losse pc schakel je Tamper Protection in of (tijdelijk bij troubleshooting) uit via **Windows-beveiliging -> Virus- en bedreigingsbeveiliging -> Instellingen beheren -> Manipulatiebeveiliging**.
- In een beheerde bedrijfsomgeving zet je Tamper Protection centraal aan via **Microsoft Intune** (Endpoint Security) of **Microsoft Defender for Endpoint**, zodat ook een lokale admin op het werkstation de schakelaar niet kan omzetten.

> [!VERIFIEER] Welke specifieke `Set-MpPreference`-instellingen onder Tamper Protection vallen en of centraal beheer via Intune of Defender Security Settings Management loopt, kan per Windows-build en Microsoft 365-licentie verschillen. Test geplande PowerShell- of GPO-aanpassingen aan Defender altijd op een machine met actieve Tamper Protection.

## Voorbeelduitvoer

Voorbeelduitvoer van `Get-MpPreference` en `Get-MpComputerStatus` op een beveiligd Windows 11-werkstation (`WS-PILOT01`):

```text output
EnableControlledFolderAccess            : 2
ControlledFolderAccessProtectedFolders  : {D:\Projectdata}
ControlledFolderAccessAllowedApplications : {C:\Program Files\ContosoApp\app.exe}

IsTamperProtected         : True
TamperProtectionSource    : ATP
RealTimeProtectionEnabled : True
BehaviorMonitorEnabled    : True
IoavProtectionEnabled     : True
```

Hier draait Controlled Folder Access in auditmodus (`2`), is een extra projectmap toegevoegd en wordt Tamper Protection centraal afgedwongen door Microsoft Defender for Endpoint (`ATP`).

## Veelvoorkomende fouten

- **Controlled Folder Access direct op `Enabled` (`1`) zetten zonder auditperiode.** Legitieme back-up-, synchronisatie- of boekhoudsoftware wordt dan onverwacht geblokkeerd, wat leidt tot veel servicedeskmeldingen en druk om de hele functie weer uit te zetten.
- **Brede uitsluitingen toevoegen in plaats van het exacte `.exe`-pad.** Voeg bij `ControlledFolderAccessAllowedApplications` altijd het volledige, geverifieerde pad van de vertrouwde applicatie toe en nooit een gebruikersschrijfbare map zoals `Downloads` of `Temp`.
- **Proberen Tamper Protection via een on-premises GPO aan of uit te zetten.** Tamper Protection is bewust niet via klassieke lokale/AD-GPO uit te schakelen, zodat een gecompromitteerd lokaal beheeraccount of script het beleid niet kan saboteren.
- **SmartScreen op `Warn` laten staan op standaard werkplekken.** Gebruikers klikken een waarschuwing bij phishing of malafide downloads te vaak weg als *Toch uitvoeren* beschikbaar blijft; gebruik daarom `Warn and prevent bypass` waar mogelijk.

## Controle achteraf

1. Verifieer met `Get-MpComputerStatus` dat `IsTamperProtected`, `RealTimeProtectionEnabled` en `BehaviorMonitorEnabled` allemaal op `True` staan.
2. Controleer met `Get-MpPreference` de stand van `EnableControlledFolderAccess` en beoordeel Event ID `1124` (tijdens audit) of `1123` (na activering) in `Microsoft-Windows-Windows Defender/Operational`.
3. Controleer met `Get-ProcessMitigation -System` dat kernmitigaties zoals `DEP`, `ASLR` en `CFG` actief zijn en verifieer op een pilotmachine dat kritieke bedrijfsapplicaties stabiel blijven draaien.
4. Test met een proefbestand (zonder schadelijke code, bijvoorbeeld via de officiële Microsoft Defender SmartScreen-demopagina) of SmartScreen en blokkade van omzeiling naar wens werken.
