---
id: wsrv-gpo-restricted-groups-local-users
title: Lokale administrators beheren via GPO Restricted Groups versus GPP Local Users and Groups
category: windows-server
subcategory: Group Policy
description: Beheer lidmaatschap van de lokale groep Administrators centraal en veilig met GPO Restricted Groups of Group Policy Preferences.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, Active Directory, Group Policy]
tags: [gpo, restricted groups, gpp, local users and groups, administrators, least privilege, active directory, hardening]
wp: [B1-K2-W2, P2-K1-W2]
related: [gpo-ontwerp-ou-structuur-richtlijnen, gpo-security-filtering-delegatie, windows-server-gpo-preferences-item-level-targeting, windows-server-hardening-checklist]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Ongecontroleerd lidmaatschap van de lokale groep `Administrators` op servers en werkstations is een van de grootste beveiligingsrisico's in Active Directory. Wanneer aanvallers een werkstation of member server overnemen, gebruiken ze lokale beheerrechten om inloggegevens uit het geheugen te lezen en zich lateraal door het netwerk te verplaatsen.

Met Group Policy kun je het lidmaatschap van lokale groepen centraal afdwingen. Daarbij heb je twee veelgebruikte mechanismen: **Restricted Groups** (onder Computer Configuration > Policies > Windows Settings > Security Settings) en **Group Policy Preferences (GPP) Local Users and Groups** (onder Preferences > Control Panel Settings). Beide bieden een eigen balans tussen strikte vervanging en flexibele uitzonderingen.

| Methode | Gedrag op lokale groep | Ondersteunt Item-Level Targeting | Aanbevolen gebruiksscenario |
| --- | --- | --- | --- |
| Restricted Groups (`Members of this group`) | Overschrijft de volledige ledenlijst bij elke GPO-verversing | Nee | Strikte baseline waar geen lokale uitzonderingen mogen bestaan |
| Restricted Groups (`This group is a member of`) | Voegt AD-groep toe zonder bestaande leden te verwijderen | Nee | Een domeingroep toevoegen met behoud van bestaande leden |
| GPP Local Users and Groups (`Update` zonder delete) | Voegt leden toe of verwijdert specifieke leden | Ja | Gelaagd beheer per OU of specifieke servergroep |
| GPP Local Users and Groups (`Update` met `Delete all member users/groups`) | Leegt eerst de groep en voegt alleen toegestane groepen toe | Ja | Strikte controle gecombineerd met gerichte uitzonderingen per server |

Kies voor servers bij voorkeur een aparte AD-beveiligingsgroep per serverrol of beheerlaag (bijvoorbeeld `GRP-SRV-LocalAdmins`) en wijs nooit individuele gebruikersaccounts direct toe aan lokale beheerdersgroepen.

## Stappenplan

Maak eerst een dedicated AD-beveiligingsgroep aan en bereid een nieuwe GPO voor die gekoppeld wordt aan de OU met member servers.

```powershell safe
Import-Module ActiveDirectory, GroupPolicy
Get-ADOrganizationalUnit -Filter 'Name -like "*Servers*"' | Select-Object Name, DistinguishedName
Get-GPO -All | Where-Object { $_.DisplayName -like "*LocalAdmin*" } | Select-Object DisplayName, Id
```

Maak nu de AD-groep aan, koppel de GPO aan de server-OU en controleer het huidige lidmaatschap op een doelserver voordat je het beleid actief maakt.

```powershell change admin
# Nieuwe AD-groep voor serverbeheerders aanmaken
New-ADGroup -Name "GRP-SRV-LocalAdmins" `
    -GroupCategory Security `
    -GroupScope Global `
    -Path "OU=Groepen,OU=Beheer,DC=contoso,DC=local" `
    -Description "Lokale administrators op member servers"

# GPO aanmaken en koppelen aan de OU MemberServers
New-GPO -Name "SRV-SEC-LocalAdmins" -Comment "Beheert lokale Administrators via GPP Local Users and Groups"
New-GPLink -Name "SRV-SEC-LocalAdmins" -Target "OU=MemberServers,DC=contoso,DC=local" -LinkEnabled Yes
```

Configureer vervolgens de instelling in de Group Policy Management Console (GPMC):

1. Open `gpmc.msc`, klik met rechts op `SRV-SEC-LocalAdmins` en kies **Edit**.
2. Navigeer voor GPP naar `Computer Configuration > Preferences > Control Panel Settings > Local Users and Groups`.
3. Kies **New > Local Group**, stel **Action** in op `Update` en selecteer bij **Group name** `Administrators (built-in)`.
4. Vink **Delete all member users** en **Delete all member groups** aan voor een schone baseline en voeg onder **Members** `CONTOSO\Domain Admins` en `CONTOSO\GRP-SRV-LocalAdmins` toe.
5. Forceer daarna het beleid op een testserver en controleer het resultaat.

```cmd admin
gpupdate /force
net localgroup Administrators
```

## Voorbeeld

Onderstaande uitvoer toont de verificatie op member server `SRV-APP01.contoso.local` nadat de GPO `SRV-SEC-LocalAdmins` is toegepast.

```text output
PS C:\> Invoke-Command -ComputerName SRV-APP01.contoso.local -ScriptBlock { Get-LocalGroupMember -Group "Administrators" }

ObjectClass Name                        PrincipalSource PSComputerName
----------- ----                        --------------- --------------
User        SRV-APP01\Administrator     Local           SRV-APP01.contoso.local
Group       CONTOSO\Domain Admins       ActiveDirectory SRV-APP01.contoso.local
Group       CONTOSO\GRP-SRV-LocalAdmins ActiveDirectory SRV-APP01.contoso.local
```

De ingebouwde lokale `Administrator` blijft altijd behouden; niet-geautoriseerde losse accounts zijn automatisch verwijderd.

## Veelvoorkomende fouten

- **Per ongeluk `Domain Admins` verwijderen uit lokale `Administrators`:** Bij zowel Restricted Groups (`Members of this group`) als GPP met `Delete all member groups` moet je `CONTOSO\Domain Admins` expliciet weer toevoegen, anders verliezen domeinbeheerders directe lokale toegang.
- **Restricted Groups koppelen op de OU `Domain Controllers`:** Op domeincontrollers bestaat geen aparte lokale `Administrators`-groep; daar beheer je de domeinbrede `BUILTIN\Administrators`. Koppel serverbeleid altijd uitsluitend op member server-OU's.
- **Conflicterende GPO's met Restricted Groups en GPP tegelijk:** Restricted Groups wordt verwerkt tijdens de Security Settings-fase en GPP later; wanneer beide dezelfde groep aanpassen ontstaan onvoorspelbare ledenlijsten. Kies één methode per OU-structuur.
- **Niet-bestaande of hernoemde groepsnaam gebruikt in GPP:** Selecteer altijd `Administrators (built-in)` uit de keuzelijst in plaats van handmatig tekst te typen, zodat het beleid op de welbekende SID `S-1-5-32-544` werkt ongeacht de Windows-taal.

## Controle achteraf

Controleer op meerdere servers in de OU welke leden daadwerkelijk in de lokale groep `Administrators` staan en bekijk het toegepaste GPO-rapport.

```powershell safe
Get-LocalGroupMember -Group "Administrators" | Select-Object ObjectClass, Name, PrincipalSource
Get-GPOReport -Name "SRV-SEC-LocalAdmins" -ReportType Html -Path "C:\Temp\SRV-SEC-LocalAdmins.html"
```

Controleer in de uitvoer dat alleen de ingebouwde lokale `Administrator`, `CONTOSO\Domain Admins` en de beoogde beheergroep (`CONTOSO\GRP-SRV-LocalAdmins`) aanwezig zijn en dat `SRV-SEC-LocalAdmins.html` geen ontbrekende SID-verwijzingen toont.
---
id: wsrv-gpo-software-restriction-applocker
title: AppLocker-beleid opstellen, testen in auditmodus en uitrollen via GPO
category: windows-server
subcategory: Group Policy
description: Stel AppLocker-regels op voor applicatiebeheer, test ze veilig in auditmodus en rol het beleid centraal uit via Group Policy.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, Group Policy, AppLocker]
tags: [applocker, application whitelisting, gpo, audit only, appidsvc, powershell, hardening, security]
wp: [P2-K1-W2, P2-K2-W1]
related: [wsrv-gpo-powershell-scriptblock-logging, wsrv-gpo-audit-policy-subcategories, gpo-beheer-powershell, windows-server-hardening-checklist]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

AppLocker beperkt welke uitvoerbare bestanden, scripts, Windows Installers en DLL's op Windows Server en Windows Enterprise-clients mogen starten. Door alleen goedgekeurde applicaties toe te staan (allowlisting) verklein je de kans dat ransomware, ongeautoriseerde beheertools of kwaadaardige scripts worden uitgevoerd.

Een directe uitrol in afdwingingsmodus (`Enabled`) zonder vooronderzoek blokkeert vrijwel altijd legitieme bedrijfssoftware of updates. Daarom stel je AppLocker altijd eerst op een referentieserver op, rol je het beleid via GPO uit in **Audit only**-modus en analyseer je de gebeurtenislogboeken voordat je overschakelt naar afdwinging. Daarnaast moet de Windows-service **Application Identity (`AppIDSvc`)** automatisch starten op elk doelsysteem.

| Regelcollectie | Bestanden die worden gecontroleerd | Aanbevolen startmodus | Opmerking |
| --- | --- | --- | --- |
| Executable Rules (`Exe`) | `.exe`, `.com` | AuditOnly -> Enabled | Start hier altijd mee en maak eerst de standaardregels aan |
| Windows Installer Rules (`Msi`) | `.msi`, `.msp`, `.mst` | AuditOnly -> Enabled | Voorkomt ongeautoriseerde software-installaties |
| Script Rules (`Script`) | `.ps1`, `.bat`, `.cmd`, `.vbs`, `.js` | AuditOnly -> Enabled | Zet PowerShell automatisch in Constrained Language Mode bij afdwinging |
| DLL Rules (`Dll`) | `.dll`, `.ocx` | Alleen na uitgebreide test | Hogere CPU-impact; alleen inschakelen als het risicoprofiel dit vereist |

Gebruik bij voorkeur **Publisher-regels** (digitaal ondertekende software) boven **Path-regels**, en zet **File Hash-regels** alleen in voor ongesigneerde interne tools.

## Stappenplan

Controleer op een referentieserver eerst de status van de service `AppIDSvc` en het huidige effectieve AppLocker-beleid.

```powershell safe
Get-Service -Name AppIDSvc | Select-Object Name, Status, StartType
Get-AppLockerPolicy -Effective | Format-List
```

Genereer een basisbeleid in XML-formaat op basis van de standaard Windows- en Program Files-mappen en voeg een goedgekeurde applicatiemap toe. Zet de handhavingsmodus expliciet op `AuditOnly` voordat je het beleid naar een GPO schrijft.

```powershell change admin
# Bestandsinformatie ophalen van een goedgekeurde applicatiemap (bijv. C:\Program Files\ContosoTool)
$fileInfo = Get-AppLockerFileInformation -Directory "C:\Program Files\ContosoTool" -Recurse -FileType Exe

# Publisher-regels genereren met fallback naar Hash voor ongesigneerde bestanden
$policy = New-AppLockerPolicy -FileInformation $fileInfo -RuleType Publisher, Hash -User "Everyone" -Optimize
$policy.ToXml() | Set-Content -Path "C:\Temp\AppLocker-Custom.xml" -Encoding UTF8

# GPO aanmaken en het XML-beleid koppelen aan de GPO in Active Directory
Import-Module GroupPolicy
$gpo = New-GPO -Name "SRV-SEC-AppLocker-Audit"
$ldapPath = "LDAP://CN={$($gpo.Id)},CN=Policies,CN=System,DC=contoso,DC=local"
Set-AppLockerPolicy -XmlPolicy "C:\Temp\AppLocker-Custom.xml" -Ldap $ldapPath -Merge
```

Configureer in `gpmc.msc` binnen dezelfde GPO twee essentiële onderdelen:

1. Ga naar `Computer Configuration > Policies > Windows Settings > Security Settings > System Services > Application Identity` en zet het opstarttype op **Automatic**.
2. Ga naar `Computer Configuration > Policies > Windows Settings > Security Settings > Application Control Policies > AppLocker`, klik op **Configure rule enforcement** en zet voor Executable, Windows Installer en Script de modus op **Audit only**. Voeg via rechtsklik op elke regelcollectie ook **Create Default Rules** toe.

Test daarna op een pilotserver of een specifiek bestand wordt toegestaan of gelogd.

```powershell safe
Test-AppLockerPolicy -XmlPolicy "C:\Temp\AppLocker-Custom.xml" -Path "C:\Windows\System32\notepad.exe" -User "CONTOSO\j.janssen"
```

## Voorbeeld

Onderstaande uitvoer toont een auditmelding op `SRV-APP01.contoso.local` (Event ID `8003`: zou zijn geblokkeerd in afdwingingsmodus) uit het AppLocker-logboek.

```text output
PS C:\> Get-WinEvent -LogName "Microsoft-Windows-AppLocker/EXE and DLL" -MaxEvents 2 |
    Select-Object TimeCreated, Id, LevelDisplayName, Message

TimeCreated         Id LevelDisplayName Message
-----------         -- ---------------- -------
09-12-2026 14:22:18 8003 Warning          %OSDRIVE%\USERS\PUBLIC\TOOLS\PUTTY.EXE was allowed to run but would have been prevented from running if the AppLocker policy were enforced.
09-12-2026 14:21:05 8002 Information      %SYSTEM32%\SVCHOST.EXE was allowed to run.
```

Door enkele weken alle Event ID's `8003` (EXE/DLL) en `8006` (MSI/Script) te verzamelen, breng je ontbrekende legitieme applicaties in kaart voordat je overschakelt naar **Enforce rules**.

## Veelvoorkomende fouten

- **Vergeten de service `AppIDSvc` op Automatic te zetten:** Zonder draaiende Application Identity-service doet het hele AppLocker-beleid niets, ook al geeft `gpresult` aan dat de GPO is toegepast.
- **Geen Default Rules aangemaakt voor `Windows` en `Program Files`:** Zonder de standaardregels blokkeert AppLocker in afdwingingsmodus essentiële besturingssysteembestanden, waardoor Windows onbruikbaar kan worden.
- **Schrijfbare submappen binnen `C:\Windows` niet uitgesloten:** Mappen zoals `C:\Windows\Tasks` en `C:\Windows\Temp` zijn soms schrijfbaar voor standaardgebruikers; gebruik uitsluitingen of controleer NTFS-rechten zodat aanvallers de standaard padregel niet misbruiken.
- **Direct Script Rules afdwingen zonder interne beheerscripts te signeren:** Zodra Script Rules op `Enforce` staan, schakelt PowerShell voor niet-goedgekeurde scripts over naar Constrained Language Mode, wat bestaande log-on- of monitoringscripts kan breken.

## Controle achteraf

Verifieer op een doelsysteem dat de service draait, het effectieve beleid geladen is en welke gebeurtenissen zijn gelogd.

```powershell safe
Get-Service -Name AppIDSvc | Select-Object Name, Status, StartType
(Get-AppLockerPolicy -Effective).RuleCollections | Select-Object RuleCollectionType, EnforcementMode, Count
Get-WinEvent -LogName "Microsoft-Windows-AppLocker/EXE and DLL" -FilterXPath "*[System[(EventID=8003 or EventID=8004)]]" -ErrorAction SilentlyContinue |
    Select-Object -First 10 TimeCreated, Id, Message
```

Controleer dat `AppIDSvc` de status `Running` heeft, dat de gewenste collecties op `AuditOnly` (tijdens test) of `Enabled` (productie) staan en dat er geen onverwachte blokkades (`8003`/`8004`) van legitieme software optreden.
---
id: wsrv-gpo-windows-defender-firewall-profielen
title: Windows Defender Firewall-profielen (Domain, Private, Public) centraal beheren via GPO
category: windows-server
subcategory: Group Policy
description: Configureer en dwing Windows Defender Firewall-profielen, logging en rolregels centraal af via Group Policy en PowerShell.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, Group Policy, Windows Firewall]
tags: [firewall, windows defender firewall, gpo, netsecurity, open-netgpo, hardening, domain profile, logging]
wp: [B1-K2-W2, P2-K1-W2]
related: [windows-server-firewall-rolregels-beheernetwerk, wsrv-gpo-winrm-centraal-configureren, wsrv-gpo-rdp-nla-sessiebeveiliging, windows-server-hardening-checklist]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het uitschakelen van de Windows Defender Firewall op interne servers is een verouderde gewoonte die laterale verplaatsing in het netwerk sterk vergemakkelijkt. Door alle drie de netwerkprofielen (**Domain**, **Private** en **Public**) centraal via Group Policy te beheren, zorg je voor een consistente, controleerbare netwerkscheiding zonder dat lokale beheerders de firewall per ongeluk uitschakelen.

Met de PowerShell-module `NetSecurity` kun je firewallprofielen en regels rechtstreeks in een GPO schrijven via `Open-NetGPO` en `Save-NetGPO`. Zo documenteer je elke uitzondering als code en voorkom je handmatige klikfouten in de Group Policy Management Editor.

| Profiel | Wanneer actief | Aanbevolen inkomend | Aanbevolen uitgaand | Lokale regels samenvoegen |
| --- | --- | --- | --- | --- |
| Domain | Netwerkadapter bereikt een domeincontroller van het eigen AD-domein | Block | Allow (of strikt op DMZ) | Alleen toestaan indien lokaal rolbeheer nodig is |
| Private | Thuis- of vertrouwd niet-domeinnetwerk | Block | Allow | False (op servers uitschakelen) |
| Public | Onvertrouwd of onbekend netwerksegment | Block | Allow | False (altijd uitschakelen) |

Door daarnaast firewall-logging voor geblokkeerde pakketten in te schakelen, zie je direct welke poorten een nieuwe applicatie nodig heeft voordat je gerichte uitzonderingen toevoegt.

## Stappenplan

Bekijk eerst de huidige firewallstatus en bestaande firewall-GPO's in het domein.

```powershell safe
Import-Module GroupPolicy, NetSecurity
Get-NetFirewallProfile | Select-Object Name, Enabled, DefaultInboundAction, DefaultOutboundAction, AllowLocalFirewallRules
Get-GPO -All | Where-Object { $_.DisplayName -like "*Firewall*" } | Select-Object DisplayName, ModificationTime
```

Maak een nieuwe GPO aan, open een GPO-sessie met `Open-NetGPO`, configureer de drie profielen inclusief logging en voeg een gerichte beheerregel toe voor RDP vanaf het beheersubnet.

```powershell change admin
# Nieuwe firewall-GPO aanmaken
New-GPO -Name "SRV-NET-Firewall-Baseline" -Comment "Centrale Windows Defender Firewall-profielen voor servers"

# GPO-sessie openen voor NetSecurity-cmdlets
$gpoSession = Open-NetGPO -PolicyStore "contoso.local\SRV-NET-Firewall-Baseline"

# Alle drie profielen inschakelen met standaard blokkade op inkomend verkeer en logging
Set-NetFirewallProfile -GPOSession $gpoSession -Profile Domain, Private, Public `
    -Enabled True `
    -DefaultInboundAction Block `
    -DefaultOutboundAction Allow `
    -LogBlocked True `
    -LogMaxSizeKilobytes 16384 `
    -LogFileName "%SystemRoot%\System32\LogFiles\Firewall\pfirewall.log"

# Op Private en Public lokale firewallregels verbieden
Set-NetFirewallProfile -GPOSession $gpoSession -Profile Private, Public -AllowLocalFirewallRules False

# Voorbeeld van een gerichte inkomende regel voor beheer via RDP vanuit het management-VLAN
New-NetFirewallRule -GPOSession $gpoSession `
    -DisplayName "Beheer - RDP vanaf Management VLAN" `
    -Direction Inbound `
    -Protocol TCP `
    -LocalPort 3389 `
    -RemoteAddress "10.20.10.0/24" `
    -Profile Domain `
    -Action Allow

# Wijzigingen opslaan en GPO koppelen aan de server-OU
Save-NetGPO -GPOSession $gpoSession
New-GPLink -Name "SRV-NET-Firewall-Baseline" -Target "OU=MemberServers,DC=contoso,DC=local" -LinkEnabled Yes
```

## Voorbeeld

Onderstaande uitvoer toont de effectieve firewallprofielen op `SRV-FS01.contoso.local` nadat de GPO met `gpupdate /force` is toegepast.

```text output
PS C:\> Get-NetFirewallProfile -PolicyStore ActiveStore |
    Select-Object Name, Enabled, DefaultInboundAction, DefaultOutboundAction, LogBlocked

Name    Enabled DefaultInboundAction DefaultOutboundAction LogBlocked
----    ------- -------------------- --------------------- ----------
Domain     True                Block                 Allow       True
Private    True                Block                 Allow       True
Public     True                Block                 Allow       True
```

In `ActiveStore` zie je de daadwerkelijk actieve combinatie van GPO-regels en (indien toegestaan) lokale regels.

## Veelvoorkomende fouten

- **Jezelf buitensluiten op externe servers door geen RDP- of WinRM-regel op te nemen:** Voeg altijd eerst expliciete regels toe voor beheerpoorten (zoals TCP 3389 en 5985 vanaf het beheersubnet) voordat je `DefaultInboundAction Block` koppelt aan productie-OU's.
- **Server valt terug op het `Public`-profiel na herstart:** Wanneer de service **Network Location Awareness (`NlaSvc`)** de domeincontroller bij opstarten niet direct bereikt, wordt het strengere `Public`-profiel actief. Controleer DNS-instellingen en de afhankelijkheid van netwerkservices.
- **`AllowLocalFirewallRules` op `False` zetten op servers waar Windows-rollen lokaal regels aanmaken:** Rollen zoals IIS, SQL Server of Failover Clustering maken tijdens installatie lokale firewallregels aan. Inventariseer deze regels eerst en neem ze op in aparte rol-GPO's voordat je lokale samenvoeging blokkeert.
- **Vergeten `Save-NetGPO` aan te roepen:** Wijzigingen via `-GPOSession` blijven in het geheugen totdat `Save-NetGPO -GPOSession $gpoSession` wordt uitgevoerd.

## Controle achteraf

Controleer op een doelserver de actieve profielen, de via GPO afgedwongen regels en eventuele geblokkeerde verbindingen in het firewall-logbestand.

```powershell safe
Get-NetFirewallProfile -PolicyStore ActiveStore |
    Select-Object Name, Enabled, DefaultInboundAction, AllowLocalFirewallRules, LogFileName
Get-NetFirewallRule -PolicyStore ActiveStore |
    Where-Object { $_.DisplayName -like "Beheer - *" } |
    Select-Object DisplayName, Enabled, Action, Profile
Get-Content -Path "$env:SystemRoot\System32\LogFiles\Firewall\pfirewall.log" -Tail 15 -ErrorAction SilentlyContinue
```

Verifieer dat alle drie profielen op `Enabled = True` en `DefaultInboundAction = Block` staan en dat de beheerregels actief zijn zonder onbedoelde `DROP`-regels voor legitiem beheerverkeer.
---
id: wsrv-gpo-audit-policy-subcategories
title: Advanced Audit Policy Subcategories afdwingen via GPO (SCENoApplyLegacyAuditPolicy)
category: windows-server
subcategory: Group Policy
description: Configureer gedetailleerde Windows Security-logging via Advanced Audit Policy Subcategories zonder conflicten met legacy auditbeleid.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, Group Policy, Security Auditing]
tags: [audit policy, subcategories, auditpol, scenoapplylegacyauditpolicy, security log, siem, gpo, hardening]
wp: [P2-K1-W2, P2-K2-W2]
related: [wsrv-gpo-powershell-scriptblock-logging, wsrv-gpo-software-restriction-applocker, windows-server-hardening-checklist, gpo-beheer-powershell]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Standaard legacy auditcategorieën in Windows zijn te grof: als je bijvoorbeeld de hoofdcategorie *Audit Account Logon Events* aanzet, worden duizenden ruisgebeurtenissen gelogd die het Security-logboek snel overschrijven. Met **Advanced Audit Policy Configuration** schakel je exact de benodigde subcategorieën in (zoals *Audit Logon*, *Audit Process Creation* en *Audit Security Group Management*) voor effectieve incidentdetectie en SIEM-koppeling.

Wanneer in het domein nog ergens een oude GPO bestaat met legacy auditinstellingen (zoals in de *Default Domain Policy*), kunnen die je geavanceerde subcategorieën overschrijven. Daarom moet je de beveiligingsoptie **Audit: Force audit policy subcategory settings (Windows Vista or later) to override audit policy category settings** inschakelen. Deze instelling schrijft de registerwaarde `SCENoApplyLegacyAuditPolicy = 1`.

| Instelling of tool | Functie | Locatie / Pad |
| --- | --- | --- |
| `SCENoApplyLegacyAuditPolicy` | Negeert legacy auditcategorieën ten gunste van subcategorieën | `HKLM\SYSTEM\CurrentControlSet\Control\Lsa` (`REG_DWORD = 1`) |
| Advanced Audit Policy Configuration | Granulaire keuze per subcategorie (Success / Failure) | `Computer Configuration > Policies > Windows Settings > Security Settings > Advanced Audit Policy Configuration` |
| `auditpol /get /category:*` | Toont het daadwerkelijk effectieve auditbeleid op een server | Lokale CLI (administrator vereist) |
| `auditpol /backup` | Exporteert effectieve subcategorieën naar `audit.csv` | Lokale CLI (handig voor vergelijking of documentatie) |

Door dit beleid centraal via een aparte audit-GPO uit te rollen, behoud je een overzichtelijke scheiding tussen algemene domeininstellingen en beveiligingsmonitoring.

## Stappenplan

Controleer eerst op een server het huidige auditbeleid en of `SCENoApplyLegacyAuditPolicy` al is geactiveerd.

```powershell safe
Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\Lsa" -Name "SCENoApplyLegacyAuditPolicy" -ErrorAction SilentlyContinue
auditpol /get /category:"Logon/Logoff","Account Management","Detailed Tracking"
```

Maak een nieuwe audit-GPO aan en schakel `SCENoApplyLegacyAuditPolicy` direct via PowerShell in.

```powershell change admin
Import-Module GroupPolicy

# Nieuwe GPO voor geavanceerde auditing aanmaken
New-GPO -Name "SRV-SEC-AdvancedAuditPolicy" -Comment "Afdwingen van Advanced Audit Policy Subcategories"

# Registerwaarde voor Force audit policy subcategory settings inschakelen
Set-GPRegistryValue -Name "SRV-SEC-AdvancedAuditPolicy" `
    -Key "HKLM\SYSTEM\CurrentControlSet\Control\Lsa" `
    -ValueName "SCENoApplyLegacyAuditPolicy" `
    -Type DWord `
    -Value 1

# GPO koppelen aan de server-OU
New-GPLink -Name "SRV-SEC-AdvancedAuditPolicy" -Target "OU=MemberServers,DC=contoso,DC=local" -LinkEnabled Yes
```

Configureer vervolgens de gewenste subcategorieën in `gpmc.msc` onder `Computer Configuration > Policies > Windows Settings > Security Settings > Advanced Audit Policy Configuration > System Audit Policies`:

1. **Account Management**: *Audit Security Group Management* (`Success, Failure`), *Audit User Account Management* (`Success, Failure`).
2. **Logon/Logoff**: *Audit Logon* (`Success, Failure`), *Audit Account Lockout* (`Failure`), *Audit Special Logon* (`Success`).
3. **Detailed Tracking**: *Audit Process Creation* (`Success`) en schakel onder Administrative Templates (`System > Audit Process Creation`) eventueel *Include command line in process creation events* in.
4. **System**: *Audit Security State Change* (`Success, Failure`) en *Audit Audit Policy Change* (`Success, Failure`).

Ververs het beleid op een testserver en controleer met `auditpol`.

```cmd admin
gpupdate /force
auditpol /get /category:"Detailed Tracking"
```

## Voorbeeld

Onderstaande uitvoer op `SRV-DC01.contoso.local` laat zien dat de registerwaarde actief is en dat de subcategorie *Process Creation* correct op `Success` staat.

```text output
PS C:\> auditpol /get /subcategory:"Process Creation","Logon","Security Group Management"

System audit policy
Category/Subcategory                      Setting
Detailed Tracking
  Process Creation                        Success
Logon/Logoff
  Logon                                   Success and Failure
Account Management
  Security Group Management               Success and Failure
```

## Veelvoorkomende fouten

- **Alleen Advanced Audit Policy instellen zonder `SCENoApplyLegacyAuditPolicy = 1`:** De *Default Domain Policy* bevat standaard legacy auditinstellingen die bij verversing de nieuwe subcategorieën geheel of gedeeltelijk kunnen terugdraaien.
- **Controleren met `gpresult` in plaats van `auditpol`:** `gpresult /h` geeft soms een onvolledig of vertekend beeld bij gecombineerde audit-GPO's. Gebruik op het doelsysteem altijd `auditpol /get /category:*` als bron van waarheid.
- **Te kleine maximale grootte van het Security-logboek:** Zodra je *Process Creation* (Event ID `4688`) en *Logon* (`4624`/`4625`) inschakelt, groeit het logboek sneller. Verhoog de maximale loggrootte via GPO (bijvoorbeeld naar minimaal `196608` KB of hoger) en stuur logs door naar een SIEM of Windows Event Forwarding.
- **Verkeerde `audit.csv` of ontbrekende rechten in `SYSVOL`:** Handmatig bewerken van `audit.csv` in de SYSVOL-map zonder exacte GUID's zorgt voor verwerkingsfouten; bewerk subcategorieën altijd via GPMC.

## Controle achteraf

Verifieer op een member server zowel de registerinstelling als het daadwerkelijk ontvangen van nieuwe Security-gebeurtenissen.

```powershell safe
Get-ItemPropertyValue -Path "HKLM:\SYSTEM\CurrentControlSet\Control\Lsa" -Name "SCENoApplyLegacyAuditPolicy"
auditpol /get /subcategory:"Logon","Process Creation","Security Group Management"
Get-WinEvent -FilterHashtable @{LogName = 'Security'; Id = 4624, 4625, 4688} -MaxEvents 5 |
    Select-Object TimeCreated, Id, Message
```

Controleer dat de registerwaarde `1` teruggeeft, dat `auditpol` de exact geconfigureerde waarden toont en dat recente Event ID's (`4624`, `4688`) binnenkomen in het Security-logboek.
---
id: wsrv-gpo-usb-opslag-blokkeren
title: Verwisselbare opslagmedia (USB) blokkeren of op alleen-lezen zetten via GPO
category: windows-server
subcategory: Group Policy
description: Beperk datalekken en malware-infecties door USB-opslagmedia via Group Policy volledig te blokkeren of op alleen-lezen in te stellen.
kind: procedure
platform: Windows Server 2022/2025
difficulty: beginner
tech: [Windows Server, PowerShell, Group Policy]
tags: [usb blokkeren, removable storage, gpo, dlp, alleen-lezen, werkstations, hardening, registry]
wp: [B1-K2-W2, P2-K1-W2]
related: [gpo-ontwerp-ou-structuur-richtlijnen, gpo-security-filtering-delegatie, windows-server-hardening-checklist, wsrv-gpo-software-restriction-applocker]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

USB-sticks en externe harde schijven vormen een dubbele bedreiging: ze kunnen ongemerkt vertrouwelijke bedrijfsgegevens buiten het netwerk brengen en malware introduceren op interne systemen. Met de standaard Windows Administrative Templates in Group Policy kun je toegang tot verwisselbare opslagmedia nauwkeurig reguleren zonder extra agent-software te installeren.

Je kunt kiezen tussen volledig blokkeren (lezen, schrijven én uitvoeren weigeren) of een **alleen-lezen**-beleid waarbij gebruikers nog wel bestanden van een USB-stick kunnen inlezen, maar niets kunnen wegschrijven. Via Security Filtering of een aparte OU geef je een beperkte beheergroep indien nodig een gecontroleerde uitzondering.

| Registerwaarde (onder Removable Disks GUID) | Waarde `1` (Ingeschakeld) | Praktisch effect |
| --- | --- | --- |
| `Deny_Write` | Schrijftoegang blokkeren | Alleen-lezen: voorkomt data-exfiltratie naar USB-sticks |
| `Deny_Read` | Leestoegang blokkeren | Voorkomt openen of kopiëren van bestanden vanaf USB-sticks |
| `Deny_Execute` | Uitvoeren blokkeren | Blokkeert direct starten van `.exe`-bestanden vanaf USB |
| `Deny_All` (op hoofdsleutel `RemovableStorageDevices`) | Alle verwisselbare klassen blokkeren | Blokkeert USB-sticks, optische schijven, WPD (telefoons) en tape |

De GUID `{53f5630d-b6bf-11d0-94f2-00a0c91efb8b}` staat specifiek voor **Removable Disks** (USB-flashdrives en SD-kaartlezers). Toetsenborden, muizen en smartcards vallen onder andere apparaatklassen en blijven dus gewoon werken.

## Stappenplan

Controleer eerst of er al een GPO voor verwisselbare opslag bestaat en bekijk de doel-OU voor servers of werkstations.

```powershell safe
Import-Module GroupPolicy, ActiveDirectory
Get-GPO -All | Where-Object { $_.DisplayName -like "*USB*" -or $_.DisplayName -like "*Removable*" } |
    Select-Object DisplayName, Id, ModificationTime
Get-ADOrganizationalUnit -Filter 'Name -like "*Werkstations*"' | Select-Object Name, DistinguishedName
```

Maak een nieuwe GPO aan en configureer het beleid met `Set-GPRegistryValue`. In onderstaand voorbeeld zetten we USB-sticks op **alleen-lezen** én blokkeren we het uitvoeren vanaf USB (`Deny_Write = 1` en `Deny_Execute = 1`). Voor volledige blokkade voeg je ook `Deny_Read = 1` toe.

```powershell change admin
# GPO aanmaken voor USB-beperking
New-GPO -Name "WKS-SEC-USB-AlleenLezen" -Comment "Blokkeert schrijven en uitvoeren op USB-opslagmedia"

$regKey = "HKLM\SOFTWARE\Policies\Microsoft\Windows\RemovableStorageDevices\{53f5630d-b6bf-11d0-94f2-00a0c91efb8b}"

# Schrijftoegang naar verwisselbare schijven blokkeren
Set-GPRegistryValue -Name "WKS-SEC-USB-AlleenLezen" -Key $regKey -ValueName "Deny_Write" -Type DWord -Value 1

# Uitvoeren van programma's vanaf verwisselbare schijven blokkeren
Set-GPRegistryValue -Name "WKS-SEC-USB-AlleenLezen" -Key $regKey -ValueName "Deny_Execute" -Type DWord -Value 1

# Optioneel: voor volledige blokkade ook onderstaande regel uitvoeren
# Set-GPRegistryValue -Name "WKS-SEC-USB-AlleenLezen" -Key $regKey -ValueName "Deny_Read" -Type DWord -Value 1

# Koppelen aan de OU Werkstations
New-GPLink -Name "WKS-SEC-USB-AlleenLezen" -Target "OU=Werkstations,DC=contoso,DC=local" -LinkEnabled Yes
```

In `gpmc.msc` zijn deze instellingen ook zichtbaar onder `Computer Configuration > Policies > Administrative Templates > System > Removable Storage Access`. Wil je een uitzondering maken voor een AD-groep (bijvoorbeeld `GRP-USB-Uitzondering`), geef die groep dan op het tabblad **Delegation > Advanced** het recht **Deny** op **Apply group policy**.

## Voorbeeld

Onderstaande uitvoer toont de geconfigureerde GPO-registerwaarden op `SRV-DC01.contoso.local` en de verificatie op een doelwerkstation na `gpupdate /force`.

```text output
PS C:\> Get-GPRegistryValue -Name "WKS-SEC-USB-AlleenLezen" `
    -Key "HKLM\SOFTWARE\Policies\Microsoft\Windows\RemovableStorageDevices\{53f5630d-b6bf-11d0-94f2-00a0c91efb8b}" |
    Select-Object ValueName, Type, Value

ValueName    Type  Value
---------    ----  -----
Deny_Write   DWord     1
Deny_Execute DWord     1
```

Wanneer een gebruiker nu een bestand naar een USB-stick probeert te kopiëren, toont Windows Verkenner direct de melding dat de toegang is geweigerd.

## Veelvoorkomende fouten

- **Alleen `Removable Disks` blokkeren terwijl smartphones via MTP (WPD) open blijven:** Moderne telefoons presenteren zich als *Windows Portable Devices* (`{6AC27878-A6FA-4155-BA85-F98F491D4F33}` en `{F33FDC04-D1AC-4E8E-9A30-19BBD4B108AE}`). Schakel ook *WPD Devices: Deny read/write access* in als je datalekken via telefoons wilt voorkomen.
- **Externe USB-harde schijven die zich als vaste schijf melden:** Sommige externe SSD's rapporteren zich als `Fixed Disk` in plaats van `Removable Disk`. Combineer dit beleid op streng beveiligde systemen met **Device Installation Restrictions** (blokkeren op Device Setup Class) of Microsoft Defender Device Control.
- **Alleen onder `User Configuration` configureren:** Een gebruiker met lokale rechten of via systeemprocessen kan gebruikersbeleid soms omzeilen; pas USB-blokkades bij voorkeur toe onder `Computer Configuration` op de werkstation- of server-OU.
- **Vergeten een reeds aangesloten USB-stick opnieuw in te pluggen tijdens testen:** Het beleid wordt pas actief voor nieuw aangekoppelde volumes of na een herstart van het systeem.

## Controle achteraf

Controleer op een doelcomputer of de beleidsregisterwaarden aanwezig zijn en test fysiek met een test-USB-stick of schrijven wordt geweigerd.

```powershell safe
Get-ItemProperty -Path "HKLM:\SOFTWARE\Policies\Microsoft\Windows\RemovableStorageDevices\{53f5630d-b6bf-11d0-94f2-00a0c91efb8b}" -ErrorAction SilentlyContinue |
    Select-Object Deny_Read, Deny_Write, Deny_Execute
gpresult /r /scope computer
```

Controleer dat `Deny_Write` en `Deny_Execute` beide op `1` staan en dat de GPO `WKS-SEC-USB-AlleenLezen` voorkomt onder **Applied Group Policy Objects**.
---
id: wsrv-gpo-powershell-scriptblock-logging
title: PowerShell Script Block Logging, Module Logging en Transcription inschakelen via GPO
category: windows-server
subcategory: Group Policy
description: Schakel PowerShell Script Block Logging, Module Logging en centrale Transcription in via Group Policy voor diepgaande beveiligingsmonitoring.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, Group Policy, Security Monitoring]
tags: [powershell logging, script block logging, module logging, transcription, event 4104, gpo, blue team, hardening]
wp: [P2-K1-W2, P2-K2-W2]
related: [wsrv-gpo-audit-policy-subcategories, wsrv-gpo-software-restriction-applocker, windows-server-hardening-checklist, gpo-beheer-powershell]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Aanvallers gebruiken PowerShell vaak zonder bestanden op schijf achter te laten (*fileless attacks*) of met versleutelde Base64-commando's. Standaard logt Windows PowerShell te weinig details om achteraf te reconstrueren welk script exact is uitgevoerd. Door **Script Block Logging**, **Module Logging** en **Transcription** via Group Policy in te schakelen, leg je de volledige gedecodeerde scriptinhoud vast.

Script Block Logging schrijft Event ID `4104` naar het logboek `Microsoft-Windows-PowerShell/Operational`, zelfs wanneer een script dynamisch in het geheugen wordt opgebouwd of gedeobfusceerd. Transcription slaat daarnaast een tekstueel verslag van elke interactieve en niet-interactieve PowerShell-sessie op in een centrale of lokale map.

| Logfunctie | Event ID / Uitvoer | Voordeel | Aandachtspunt |
| --- | --- | --- | --- |
| Script Block Logging | Event ID `4104` (en optioneel `4105`/`4106`) | Logt gedecodeerde code vlak voor uitvoering | Kan bij veel geautomatiseerde scripts logvolume vergroten |
| Module Logging | Event ID `4103` | Legt pipeline-uitvoering en parameters van modules vast | Gebruik `*` voor alle modules of specificeer risicomodules |
| PowerShell Transcription | `.txt`-bestanden per sessie met tijdstempel | Volledige invoer én uitvoer van elke sessie leesbaar | Vereist beveiligde outputmap met strikte NTFS-rechten (write-only voor clients) |

Combineer deze GPO met een verhoogde loggrootte voor `Microsoft-Windows-PowerShell/Operational` (bijvoorbeeld 100 MB of meer) en doorsturen naar een centrale logserver of SIEM.

## Stappenplan

Controleer eerst of er al PowerShell-loggingbeleid actief is op een testserver.

```powershell safe
Get-ItemProperty -Path "HKLM:\SOFTWARE\Policies\Microsoft\Windows\PowerShell\ScriptBlockLogging" -ErrorAction SilentlyContinue
Get-ItemProperty -Path "HKLM:\SOFTWARE\Policies\Microsoft\Windows\PowerShell\ModuleLogging" -ErrorAction SilentlyContinue
Get-ItemProperty -Path "HKLM:\SOFTWARE\Policies\Microsoft\Windows\PowerShell\Transcription" -ErrorAction SilentlyContinue
```

Maak een nieuwe GPO aan en schakel Script Block Logging, Module Logging (voor alle modules `*`) en Transcription in via `Set-GPRegistryValue`. Zorg dat de doelmap voor transcripties bestaat en zodanig is beveiligd dat computers er bestanden kunnen aanmaken, maar niet kunnen lezen of verwijderen wat andere servers schreven.

```powershell change admin
Import-Module GroupPolicy

$gpoName = "SRV-SEC-PowerShell-Logging"
New-GPO -Name $gpoName -Comment "Schakelt PowerShell Script Block, Module Logging en Transcription in"

# 1. Script Block Logging inschakelen
$sbKey = "HKLM\SOFTWARE\Policies\Microsoft\Windows\PowerShell\ScriptBlockLogging"
Set-GPRegistryValue -Name $gpoName -Key $sbKey -ValueName "EnableScriptBlockLogging" -Type DWord -Value 1

# 2. Module Logging inschakelen voor alle modules (*)
$modKey = "HKLM\SOFTWARE\Policies\Microsoft\Windows\PowerShell\ModuleLogging"
Set-GPRegistryValue -Name $gpoName -Key $modKey -ValueName "EnableModuleLogging" -Type DWord -Value 1
Set-GPRegistryValue -Name $gpoName -Key "$modKey\ModuleNames" -ValueName "*" -Type String -Value "*"

# 3. Transcription inschakelen met uitvoerheaders naar lokale of centrale map
$trKey = "HKLM\SOFTWARE\Policies\Microsoft\Windows\PowerShell\Transcription"
Set-GPRegistryValue -Name $gpoName -Key $trKey -ValueName "EnableTranscripting" -Type DWord -Value 1
Set-GPRegistryValue -Name $gpoName -Key $trKey -ValueName "EnableInvocationHeader" -Type DWord -Value 1
Set-GPRegistryValue -Name $gpoName -Key $trKey -ValueName "OutputDirectory" -Type String -Value "C:\Logs\PSTranscripts"

# Koppelen aan de server-OU
New-GPLink -Name $gpoName -Target "OU=MemberServers,DC=contoso,DC=local" -LinkEnabled Yes
```

Voer op een testserver `gpupdate /force` uit en start daarna een nieuwe PowerShell-sessie om de logging te activeren.

## Voorbeeld

Onderstaande uitvoer toont Event ID `4104` op `SRV-APP01.contoso.local` direct nadat een beheerder een commando uitvoert in een nieuwe PowerShell-sessie.

```text output
PS C:\> Get-WinEvent -FilterHashtable @{LogName = 'Microsoft-Windows-PowerShell/Operational'; Id = 4104} -MaxEvents 2 |
    Select-Object TimeCreated, Id, LevelDisplayName, Message

TimeCreated         Id LevelDisplayName Message
-----------         -- ---------------- -------
09-12-2026 15:04:12 4104 Verbose        Creating Scriptblock text (1 of 1):
                                        Get-ADUser -Filter * -Properties LastLogonDate | Select-Object Name, LastLogonDate
                                        ScriptBlock ID: 8e41c2a9-7f32-4a11-9c20-0a44f12b78e1
09-12-2026 15:03:55 4104 Verbose        Creating Scriptblock text (1 of 1):
                                        Import-Module ActiveDirectory
```

In `C:\Logs\PSTranscripts\<datum>\` verschijnt daarnaast een tekstbestand met gebruikersnaam, tijdstempel, proces-ID en volledige commando-uitvoer.

## Veelvoorkomende fouten

- **Wachtwoorden in platte tekst in beheerscripts:** Omdat Script Block Logging en Transcription volledige commando's vastleggen, belanden hardcoded wachtwoorden direct in de logs. Gebruik altijd `Read-Host -AsSecureString`, gMSA's of een kluis zoals SecretManagement.
- **Te ruime NTFS-rechten op een centrale Transcription-share:** Als elke gebruiker leesrechten heeft op de centrale transcript-share, kan een aanvaller gevoelige beheeruitvoer van andere servers meelezen. Geef `Domain Computers` alleen `Create Files / Write Data` en `Authenticated Users` geen leesrechten op submapniveau.
- **Vergeten dat lopende PowerShell-sessies het nieuwe beleid nog niet zien:** Bestaande PowerShell-vensters lezen de registerwaarden alleen bij het starten van de sessie. Open na `gpupdate /force` een nieuw PowerShell-venster om te testen.
- **`EnableScriptBlockInvocationLogging` onnodig aanzetten:** Deze extra optie logt elke start en stop van elk scriptblok (`4105`/`4106`) en veroorzaakt enorm veel logruis; laat deze in de meeste omgevingen uitgeschakeld.

## Controle achteraf

Verifieer op een doelserver dat de drie registerinstellingen actief zijn, dat Event ID `4104` wordt weggeschreven en dat er een transcriptbestand is aangemaakt.

```powershell safe
Get-ItemProperty -Path "HKLM:\SOFTWARE\Policies\Microsoft\Windows\PowerShell\ScriptBlockLogging" | Select-Object EnableScriptBlockLogging
Get-WinEvent -FilterHashtable @{LogName = 'Microsoft-Windows-PowerShell/Operational'; Id = 4104} -MaxEvents 3 |
    Select-Object TimeCreated, Id
Get-ChildItem -Path "C:\Logs\PSTranscripts" -Recurse -File -ErrorAction SilentlyContinue |
    Select-Object -Last 5 FullName, LastWriteTime
```

Controleer dat `EnableScriptBlockLogging` op `1` staat, dat recente `4104`-events verschijnen en dat nieuwe transcriptbestanden met de huidige datum worden aangemaakt.
---
id: wsrv-gpo-rdp-nla-sessiebeveiliging
title: RDP Network Level Authentication (NLA) en encryptieniveau afdwingen via GPO
category: windows-server
subcategory: Group Policy
description: Beveilig Remote Desktop-verbindingen op Windows Server door Network Level Authentication, TLS-beveiliging en sessietime-outs af te dwingen via GPO.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, Group Policy, Remote Desktop]
tags: [rdp, nla, network level authentication, tls, terminal services, sessietimeout, gpo, hardening]
wp: [B1-K2-W2, P2-K1-W2]
related: [wsrv-gpo-windows-defender-firewall-profielen, wsrv-gpo-winrm-centraal-configureren, windows-server-hardening-checklist, windows-server-firewall-rolregels-beheernetwerk]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Remote Desktop Protocol (RDP) is een veelgebruikt doelwit voor brute-force-aanvallen en kwetsbaarheden in de pre-authenticatiefase. Door **Network Level Authentication (NLA)** verplicht te stellen via Group Policy moet een gebruiker zich eerst authentiseren via Kerberos of CredSSP voordat er een volledige grafische RDP-sessie op de server wordt opgebouwd.

Naast NLA is het belangrijk om de beveiligingslaag op **SSL (TLS 1.0/1.2)** af te dwingen, het minimale versleutelingsniveau op **High** te zetten en tijdslimieten voor inactieve en verbroken sessies te configureren. Zo voorkom je dat vergeten beheersessies dagenlang open blijven staan met waardevolle Kerberos-tickets in het geheugen.

| Registerwaarde (onder `...\Policies\Microsoft\Windows NT\Terminal Services`) | Waarde | Betekenis |
| --- | --- | --- |
| `UserAuthentication` | `1` | Verplicht Network Level Authentication (NLA) voor alle RDP-verbindingen |
| `SecurityLayer` | `2` | Dwingt SSL/TLS af voor serverauthenticatie en versleuteling |
| `MinEncryptionLevel` | `3` | Stelt het minimale encryptieniveau in op **High** (128-bit) |
| `MaxIdleTime` | `900000` (ms) | Verbreekt of vergrendelt een inactieve RDP-sessie na 15 minuten |
| `MaxDisconnectionTime` | `3600000` (ms) | Meldt een verbroken (disconnected) sessie automatisch af na 1 uur |

Combineer deze RDP-hardening altijd met firewallbeperkingen zodat poort TCP `3389` uitsluitend bereikbaar is vanaf een beheersubnet of Jump Host.

## Stappenplan

Controleer op een doelserver eerst de huidige RDP-instellingen en actieve sessies.

```powershell safe
Get-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\Terminal Server\WinStations\RDP-Tcp" |
    Select-Object UserAuthentication, SecurityLayer, MinEncryptionLevel
Get-ItemProperty -Path "HKLM:\SOFTWARE\Policies\Microsoft\Windows NT\Terminal Services" -ErrorAction SilentlyContinue
```

Maak een nieuwe GPO aan en schrijf de geharde RDP-instellingen via `Set-GPRegistryValue`. In dit voorbeeld schakelen we ook wachtwoordopslag door RDP-clients uit (`DisablePasswordSaving = 1`).

```powershell change admin
Import-Module GroupPolicy

$gpoName = "SRV-SEC-RDP-Hardening"
$tsKey = "HKLM\SOFTWARE\Policies\Microsoft\Windows NT\Terminal Services"

New-GPO -Name $gpoName -Comment "Dwingt RDP NLA, TLS, High Encryption en sessietime-outs af"

# NLA, TLS-beveiligingslaag en High Encryption afdwingen
Set-GPRegistryValue -Name $gpoName -Key $tsKey -ValueName "UserAuthentication" -Type DWord -Value 1
Set-GPRegistryValue -Name $gpoName -Key $tsKey -ValueName "SecurityLayer" -Type DWord -Value 2
Set-GPRegistryValue -Name $gpoName -Key $tsKey -ValueName "MinEncryptionLevel" -Type DWord -Value 3

# Opslaan van RDP-wachtwoorden verbieden
Set-GPRegistryValue -Name $gpoName -Key $tsKey -ValueName "DisablePasswordSaving" -Type DWord -Value 1

# Tijdslimieten: 15 min idle (900000 ms) en 1 uur disconnected (3600000 ms)
Set-GPRegistryValue -Name $gpoName -Key $tsKey -ValueName "MaxIdleTime" -Type DWord -Value 900000
Set-GPRegistryValue -Name $gpoName -Key $tsKey -ValueName "MaxDisconnectionTime" -Type DWord -Value 3600000

# Koppelen aan de server-OU
New-GPLink -Name $gpoName -Target "OU=MemberServers,DC=contoso,DC=local" -LinkEnabled Yes
```

In `gpmc.msc` vind je deze instellingen terug onder `Computer Configuration > Policies > Administrative Templates > Windows Components > Remote Desktop Services > Remote Desktop Session Host > Security` en `Session Time Limits`.

## Voorbeeld

Onderstaande uitvoer toont de verificatie op `SRV-APP01.contoso.local` na het toepassen van de GPO met `gpupdate /force`.

```text output
PS C:\> Get-ItemProperty -Path "HKLM:\SOFTWARE\Policies\Microsoft\Windows NT\Terminal Services" |
    Select-Object UserAuthentication, SecurityLayer, MinEncryptionLevel, DisablePasswordSaving, MaxIdleTime, MaxDisconnectionTime

UserAuthentication    : 1
SecurityLayer         : 2
MinEncryptionLevel    : 3
DisablePasswordSaving : 1
MaxIdleTime           : 900000
MaxDisconnectionTime  : 3600000
```

Bij een nieuwe RDP-verbinding zonder NLA-ondersteuning wordt de verbinding direct geweigerd voordat het Windows-aanmeldscherm wordt geladen.

## Veelvoorkomende fouten

- **Verouderde RDP-clients of Linux-tools zonder CredSSP/NLA kunnen niet meer verbinden:** Controleer dat beheerclients een actuele RDP-client gebruiken (zoals Microsoft Remote Desktop of recente FreeRDP met NLA-ondersteuning).
- **Korte `MaxDisconnectionTime` breekt langlopende beheertaken in een RDP-sessie:** Wanneer een beheerder een migratiescript in een RDP-venster start en het venster sluit, wordt het proces na `MaxDisconnectionTime` beëindigd. Voer langlopende taken uit als Scheduled Task of via PowerShell Remoting (WinRM).
- **Zelfondertekend RDP-certificaat geeft certificaatwaarschuwingen:** Bij `SecurityLayer = 2` (TLS) gebruikt de server een certificaat. Rol via AD CS een intern servercertificaat uit voor Remote Desktop Authentication om certificaatwaarschuwingen te elimineren.
- **Vergeten dat GPO-wijzigingen pas gelden voor nieuwe RDP-sessies:** Bestaande open sessies nemen nieuwe time-out- en encryptie-instellingen niet altijd direct over; test altijd door een nieuwe RDP-verbinding op te zetten.

## Controle achteraf

Controleer op een doelserver de toegepaste registerwaarden, de bereikbaarheid van poort 3389 en de actieve sessies.

```powershell safe
Get-ItemProperty -Path "HKLM:\SOFTWARE\Policies\Microsoft\Windows NT\Terminal Services" |
    Select-Object UserAuthentication, SecurityLayer, MinEncryptionLevel, MaxIdleTime, MaxDisconnectionTime
Test-NetConnection -ComputerName "SRV-APP01.contoso.local" -Port 3389 | Select-Object ComputerName, RemotePort, TcpTestSucceeded
qwinsta /server:SRV-APP01.contoso.local
```

Verifieer dat `UserAuthentication` gelijk is aan `1`, `SecurityLayer` aan `2` en `MinEncryptionLevel` aan `3`, en dat een RDP-verbinding vanaf de beheer-Jump Host met NLA succesvol tot stand komt.
---
id: wsrv-gpo-winrm-centraal-configureren
title: WinRM-listener en firewallregels centraal inschakelen op servers via GPO
category: windows-server
subcategory: Group Policy
description: Schakel Windows Remote Management (WinRM) inclusief HTTP-listener, service-opstart en beperkte firewallregels centraal in via Group Policy.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, Group Policy, WinRM]
tags: [winrm, psremoting, gpo, firewall, powershell remoting, serverbeheer, automation, listener]
wp: [B1-K2-W1, B1-K2-W2]
related: [winrm-enable-psremoting-troubleshooting, wsrv-gpo-windows-defender-firewall-profielen, windows-server-firewall-rolregels-beheernetwerk, gpo-beheer-powershell]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voor gecentraliseerd beheer met PowerShell Remoting (`Invoke-Command`, `Enter-PSSession`), Windows Admin Center en Server Manager moet Windows Remote Management (WinRM) op elke server correct geconfigureerd zijn. Handmatig `Enable-PSRemoting` draaien op tientallen servers is foutgevoelig en wordt niet afgedwongen bij nieuw uitgerolde systemen.

Via één overzichtelijke GPO schakel je drie onderdelen tegelijk in: de automatische configuratie van de WinRM-listener (`AllowAutoConfig`), het automatisch starten van de `WinRM`-service en een Windows Defender Firewall-regel voor TCP-poort `5985` die strikt beperkt is tot het beheersubnet.

| Onderdeel in GPO | Locatie / Parameter | Aanbevolen waarde |
| --- | --- | --- |
| WinRM-listener (`AllowAutoConfig`) | `HKLM\SOFTWARE\Policies\Microsoft\Windows\WinRM\Service` | `1` (Ingeschakeld) met IPv4-filter op server-subnet of `*` |
| WinRM-service (`WinRM`) | `System Services` of `GPP Services` | Startup Mode: `Automatic` (Delayed Start) |
| Firewallregel (TCP `5985`) | `Windows Defender Firewall with Advanced Security` | Inbound Allow, Profile `Domain`, RemoteAddress beperkt tot beheer-VLAN |
| Onversleuteld verkeer (`AllowUnencrypted`) | `WinRM\Service` | `0` (Altijd uitgeschakeld; Kerberos versleutelt standaard het berichtverkeer) |

In een Active Directory-domein gebruikt WinRM over HTTP (poort `5985`) standaard Kerberos-authenticatie én berichtversleuteling op applicatieniveau. Wil je extra transportbeveiliging (TLS), rol dan daarnaast een HTTPS-listener op poort `5986` met een AD CS-certificaat uit.

## Stappenplan

Controleer eerst op een testserver de huidige status van de WinRM-service en actieve listeners.

```powershell safe
Get-Service -Name WinRM | Select-Object Name, Status, StartType
winrm enumerate winrm/config/listener
```

Maak nu de GPO aan, configureer de WinRM-beleidssleutels en voeg via `Open-NetGPO` een gerichte firewallregel toe voor het beheersubnet `10.20.10.0/24`.

```powershell change admin
Import-Module GroupPolicy, NetSecurity

$gpoName = "SRV-MGT-WinRM-Enable"
$winrmKey = "HKLM\SOFTWARE\Policies\Microsoft\Windows\WinRM\Service"

New-GPO -Name $gpoName -Comment "Schakelt WinRM-listener en beperkte firewallregel in voor beheer"

# Automatische WinRM-listener inschakelen en onversleuteld verkeer blokkeren
Set-GPRegistryValue -Name $gpoName -Key $winrmKey -ValueName "AllowAutoConfig" -Type DWord -Value 1
Set-GPRegistryValue -Name $gpoName -Key $winrmKey -ValueName "IPv4Filter" -Type String -Value "*"
Set-GPRegistryValue -Name $gpoName -Key $winrmKey -ValueName "IPv6Filter" -Type String -Value ""
Set-GPRegistryValue -Name $gpoName -Key $winrmKey -ValueName "AllowUnencryptedTraffic" -Type DWord -Value 0

# Firewallregel in dezelfde GPO aanmaken voor TCP 5985 vanaf het beheersubnet
$gpoSession = Open-NetGPO -PolicyStore "contoso.local\$gpoName"
New-NetFirewallRule -GPOSession $gpoSession `
    -DisplayName "Beheer - WinRM HTTP vanaf Management VLAN" `
    -Direction Inbound `
    -Protocol TCP `
    -LocalPort 5985 `
    -RemoteAddress "10.20.10.0/24" `
    -Profile Domain `
    -Action Allow
Save-NetGPO -GPOSession $gpoSession

# Koppelen aan de server-OU
New-GPLink -Name $gpoName -Target "OU=MemberServers,DC=contoso,DC=local" -LinkEnabled Yes
```

Stel daarnaast in `gpmc.msc` onder `Computer Configuration > Preferences > Control Panel Settings > Services` een nieuw service-item in voor `WinRM` met **Startup** op `Automatic` en **Service action** op `Start service`.

## Voorbeeld

Onderstaande uitvoer toont de succesvolle WinRM-verbinding vanaf beheerstation `SRV-MGMT01` naar `SRV-FS01.contoso.local` nadat de GPO is verwerkt.

```text output
PS C:\> Test-WSMan -ComputerName "SRV-FS01.contoso.local"

wsmid           : http://schemas.dmtf.org/wbem/wsman/identity/1/wsmanidentity.xsd
ProtocolVersion : http://schemas.dmtf.org/wbem/wsman/mstypes/1/wsman.xsd
ProductVendor   : Microsoft Corporation
ProductVersion  : OS: 0.0.0 SP: 0.0 Stack: 3.0

PS C:\> Invoke-Command -ComputerName "SRV-FS01.contoso.local" -ScriptBlock { hostname }
SRV-FS01
```

## Veelvoorkomende fouten

- **`IPv4Filter` verkeerd begrepen als bron-IP-filter:** `IPv4Filter` in de WinRM-GPO bepaalt op welke **lokale** IP-adressen van de server de listener luistert, niet vanaf welke client-IP's verbinding mag worden gemaakt. Beperk bron-IP's altijd via de Windows Defender Firewall-regel (`-RemoteAddress`).
- **Firewallregel ontbreekt of staat op `Any` voor alle netwerkprofielen:** Beperk inkomend WinRM-verkeer altijd tot het `Domain`-profiel en het beheersubnet zodat werkstations of gecompromitteerde gebruikers-VLAN's geen PowerShell Remoting naar servers kunnen openen.
- **WinRM-service staat nog op `Manual` op oudere of aangepaste images:** Hoewel Windows Server 2022/2025 WinRM standaard actief heeft, kan een hardening-image de service hebben uitgeschakeld. Dwing daarom via GPP Services af dat `WinRM` automatisch start.
- **Kerberos-fouten door ontbrekende DNS- of SPN-registratie:** Als `Test-WSMan` werkt maar `Invoke-Command` faalt met `Access is denied` of een Kerberos-fout, controleer dan of je verbinding maakt op FQDN (niet op IP-adres) en of de DNS A/PTR-records kloppen.

## Controle achteraf

Controleer op de doelserver de listener-configuratie en test vanaf het beheerstation zowel `Test-WSMan` als een read-only `Invoke-Command`.

```powershell safe
Test-WSMan -ComputerName "SRV-FS01.contoso.local"
Invoke-Command -ComputerName "SRV-FS01.contoso.local" -ScriptBlock {
    Get-Service -Name WinRM | Select-Object Name, Status, StartType
    winrm enumerate winrm/config/listener
}
```

Controleer dat `Test-WSMan` zonder foutmelding een `ProductVersion` retourneert, dat `WinRM` op `Running` en `Automatic` staat en dat de HTTP-listener op poort `5985` luistert met `Source = GPO`.
---
id: wsrv-gpo-drive-maps-printer-preferences
title: Netwerkschijven en printers dynamisch toewijzen met GPO Preferences en Item-Level Targeting
category: windows-server
subcategory: Group Policy
description: Wijs netwerkschijven en netwerkprinters flexibel per afdeling of locatie toe met Group Policy Preferences en Item-Level Targeting.
kind: procedure
platform: Windows Server 2022/2025
difficulty: beginner
tech: [Windows Server, PowerShell, Group Policy, Group Policy Preferences]
tags: [gpp, drive maps, printers, item-level targeting, netwerkschijven, logon, group policy preferences, gebruiker]
wp: [B1-K2-W1, B1-K2-W2]
related: [windows-server-gpo-preferences-item-level-targeting, gpo-ontwerp-ou-structuur-richtlijnen, gpo-troubleshooting-loopback-wmi-filters, wsrv-gpo-resultant-set-modeling-wizard]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In plaats van onoverzichtelijke logon-scripts (`net use`) of tientallen losse GPO's per afdeling, kun je met **Group Policy Preferences (GPP)** alle netwerkschijven en printers vanuit één centrale gebruikers-GPO toewijzen. Met **Item-Level Targeting (ILT)** bepaal je per schijfletter of printer exact voor welke beveiligingsgroep, IP-reeks of Active Directory-site de toewijzing geldt.

Een belangrijke keuze bij GPP Drive Maps en Shared Printers is de **Action** (`Create`, `Replace`, `Update` of `Delete`). De juiste keuze voorkomt dat openstaande bestanden op netwerkschijven tijdens een tussentijdse GPO-verversing onverwacht worden verbroken.

| GPP Action | Gedrag bij aanmelden en verversing | Aanbevolen gebruik |
| --- | --- | --- |
| `Update` | Maakt aan als het nog niet bestaat en werkt eigenschappen bij zonder te ontkoppelen | Standaardkeuze voor netwerkschijven en printers |
| `Create` | Maakt alleen aan als de schijfletter of printer nog niet bestaat | Wanneer gebruikers zelf mogen wijzigen |
| `Replace` | Verwijdert eerst en maakt opnieuw aan bij elke GPO-verversing | **Vermijden** bij Drive Maps (verbreekt open bestanden!) |
| `Delete` | Verwijdert een verouderde koppeling | Opruimen van uitgefaseerde shares of oude printservers |

Schakel daarnaast waar nodig de optie **Remove this item when it is no longer applied** in (op het tabblad *Common*) zodat een schijfletter of printer automatisch verdwijnt wanneer een medewerker van afdeling wisselt.

## Stappenplan

Controleer eerst of de doelshares en printserver bereikbaar zijn en maak een dedicated gebruikers-GPO aan.

```powershell safe
Import-Module GroupPolicy, ActiveDirectory
Test-Path "\\SRV-FS01.contoso.local\Financien$"
Get-ADGroup -Filter 'Name -like "GRP-AFD-*"' | Select-Object Name, GroupScope
```

Maak de GPO aan en koppel deze aan de OU met gebruikersaccounts.

```powershell change admin
New-GPO -Name "USR-GPP-Drives-Printers" -Comment "Netwerkschijven en printers via GPP en Item-Level Targeting"
New-GPLink -Name "USR-GPP-Drives-Printers" -Target "OU=Gebruikers,DC=contoso,DC=local" -LinkEnabled Yes
```

Configureer nu de netwerkschijf en printer in `gpmc.msc`:

1. Bewerk `USR-GPP-Drives-Printers` en ga naar `User Configuration > Preferences > Windows Settings > Drive Maps`.
2. Kies **New > Mapped Drive**, stel **Action** in op `Update`, **Location** op `\\SRV-FS01.contoso.local\Financien$`, vink **Reconnect** aan en kies bijvoorbeeld schijfletter `F:`.
3. Open het tabblad **Common**, vink **Run in logged-on user's security context** en **Item-level targeting** aan, klik op **Targeting...** en voeg **New Item > Security Group** toe voor `CONTOSO\GRP-AFD-Financien`.
4. Ga voor printers naar `User Configuration > Preferences > Control Panel Settings > Printers`, kies **New > Shared Printer**, stel **Action** in op `Update` en vul het sharepad `\\SRV-PRT01.contoso.local\PRT-Financien-01` in.
5. Voeg op het tabblad **Common** dezelfde **Item-level targeting** toe (of combineer `Security Group` met `IP Address Range` voor locatiegebonden printers).

Exporteer daarna de XML-configuratie van de GPO om de ingestelde targetingregels vast te leggen.

```powershell safe
Get-GPOReport -Name "USR-GPP-Drives-Printers" -ReportType Html -Path "C:\Temp\USR-GPP-Drives-Printers.html"
```

## Voorbeeld

Onderstaande uitvoer toont de actief gekoppelde netwerkschijven en printers voor een gebruiker uit `GRP-AFD-Financien` op werkstation `WKS-FIN01.contoso.local`.

```text output
PS C:\> Get-SmbMapping | Select-Object LocalPath, RemotePath, Status

LocalPath RemotePath                                Status
--------- ----------                                ------
F:        \\SRV-FS01.contoso.local\Financien$       OK
H:        \\SRV-FS01.contoso.local\Home$\m.devries  OK

PS C:\> Get-Printer | Where-Object { $_.Type -eq 'Connection' } | Select-Object Name, ComputerName, PortName

Name                                            ComputerName            PortName
----                                            ------------            --------
\\SRV-PRT01.contoso.local\PRT-Financien-01      SRV-PRT01.contoso.local IP_10.20.30.51
```

## Veelvoorkomende fouten

- **`Action = Replace` gebruiken bij Drive Maps:** Bij elke achtergrondverversing van Group Policy (standaard elke 90 minuten) ontkoppelt en herkoppelt Windows de netwerkschijf. Gebruikers krijgen dan foutmeldingen bij het opslaan van open Excel- of Word-documenten. Gebruik altijd `Update`.
- **Vergeten `Run in logged-on user's security context` aan te vinken:** Zonder deze optie probeert GPP de netwerkschijf of printer aan te maken onder het SYSTEM-account, dat geen toegang heeft tot gebruikersshares.
- **Printerinstallatie geblokkeerd door Point and Print Restrictions (PrintNightmare-beveiliging):** Standaard mogen niet-beheerders geen nieuwe printerstuurprogramma's installeren. Gebruik v4-stuurprogramma's of rol goedgekeurde v3-stuurprogramma's vooraf uit op de werkstations in combinatie met het beleid *Package Point and Print - Approved servers*.
- **Schijfletterconflict met lokaal station of USB-stick:** Kies schijfletters hoger in het alfabet (zoals `G:` tot en met `Z:`) zodat lokale partities, CD/DVD-stations of USB-sticks de netwerkschijf niet blokkeren.

## Controle achteraf

Controleer op een testwerkstation onder het gebruikersaccount of de schijven en printers zijn gekoppeld en of er waarschuwingen in het Application-logboek staan.

```powershell safe
Get-SmbMapping | Select-Object LocalPath, RemotePath, Status
Get-Printer | Where-Object { $_.Type -eq 'Connection' } | Select-Object Name, PrinterStatus
Get-WinEvent -FilterHashtable @{LogName = 'Application'; ProviderName = 'Group Policy Drive Maps', 'Group Policy Printers'} -MaxEvents 10 -ErrorAction SilentlyContinue |
    Select-Object TimeCreated, ProviderName, LevelDisplayName, Message
```

Controleer dat de netwerkschijven status `OK` hebben, de printer status `Normal` toont en er geen foutmeldingen (`Error` of `Warning`) van de GPP-providers aanwezig zijn.
---
id: wsrv-gpo-resultant-set-modeling-wizard
title: Group Policy Modeling en Results (gpresult /h) gebruiken voor voorafgaande impactanalyse
category: windows-server
subcategory: Group Policy
description: Voer voorafgaande impactanalyses uit met Group Policy Modeling en controleer daadwerkelijk toegepaste instellingen met gpresult en Get-GPResultantSetOfPolicy.
kind: troubleshooting
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, Group Policy, Active Directory]
tags: [gpresult, rsop, group policy modeling, impactanalyse, troubleshooting, gpo, powershell, precedence]
wp: [B1-K2-W2, P2-K2-W1]
related: [gpo-troubleshooting-loopback-wmi-filters, gpo-security-filtering-delegatie, gpo-ontwerp-ou-structuur-richtlijnen, windows-server-ad-gpo-backup-restore-powershell]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voordat je een ingrijpende GPO koppelt, een gebruiker of server naar een andere OU verplaatst, of Loopback Processing inschakelt, wil je zeker weten welke instellingen uiteindelijk winnen. In complexe domeinen met meerdere OU-lagen, WMI-filters, Security Filtering en Enforced-koppelingen is dit met het blote oog nauwelijks foutloos te voorspellen.

Windows Server biedt hiervoor twee complementaire hulpmiddelen: **Group Policy Modeling** (simulatie op een domeincontroller voor een toekomstige *wat-als*-situatie) en **Group Policy Results** (`gpresult` of `Get-GPResultantSetOfPolicy`) om het daadwerkelijk toegepaste resultaat (RSoP) op een bestaand systeem te meten.

| Methode | Type analyse | Vereist online doelcomputer | Toepassing |
| --- | --- | --- | --- |
| Group Policy Modeling Wizard (GPMC) | Simulatie (wat-als) | Nee (draait op DC) | Impact testen van OU-verplaatsing, groepslidmaatschap of Loopback |
| `gpresult /h rapport.html` | Werkelijk resultaat (RSoP) | Ja (lokaal of via `/s`) | Exact zien welke GPO won, inclusief geweigerde GPO's en WMI-resultaat |
| `gpresult /r /v` | Werkelijk resultaat (beknopt CLI) | Ja | Snelle diagnose in terminal of via WinRM |
| `Get-GPResultantSetOfPolicy` | Werkelijk resultaat via PowerShell | Ja (RPC/WMI vereist) | Geautomatiseerde rapportage naar HTML of XML over meerdere servers |

Door altijd eerst een Modeling-simulatie uit te voeren en na uitrol `gpresult /h` te controleren, voorkom je onverwachte onderbrekingen door conflicterende beleidsregels.

## Stappenplan

Bekijk eerst de GPO-overerving en koppelingsvolgorde (LSDOU: Local, Site, Domain, OU) van de doel-OU via PowerShell.

```powershell safe
Import-Module GroupPolicy
Get-GPInheritance -Target "OU=MemberServers,DC=contoso,DC=local" |
    Select-Object Path, GpoInheritanceBlocked -ExpandProperty InheritedGpoLinks |
    Select-Object DisplayName, Enabled, Enforced, Order
```

Voer voor een **wat-als**-impactanalyse de **Group Policy Modeling Wizard** uit op de beheer-server of domeincontroller:

1. Open `gpmc.msc`, klik met rechts op **Group Policy Modeling** en kies **Group Policy Modeling Wizard**.
2. Selecteer een domeincontroller die de simulatie uitvoert (bij voorkeur een DC in dezelfde AD-site als het doelsysteem).
3. Kies de gebruiker en computer (of hun toekomstige OU-containers) en simuleer indien gewenst alternatieve AD-groepen, een langzame netwerkverbinding of Loopback Processing (`Merge` / `Replace`).
4. Bestudeer op het tabblad **Settings** welke GPO bij elke instelling als **Winning GPO** wordt aangewezen.

Meet daarna op het daadwerkelijke doelsysteem het echte resultaat met `gpresult` of PowerShell.

```cmd safe
gpresult /h C:\Temp\RSoP-SRV-APP01.html /f
gpresult /r /scope computer
```

Wil je vanaf een beheerstation op afstand een RSoP-rapport genereren voor een specifieke server en gebruiker, gebruik dan `Get-GPResultantSetOfPolicy`.

```powershell safe
Get-GPResultantSetOfPolicy -Computer "SRV-APP01.contoso.local" `
    -User "CONTOSO\j.janssen" `
    -ReportType Html `
    -Path "C:\Temp\RSoP-SRV-APP01-Remote.html"
```

## Voorbeeld

Onderstaande uitvoer van `gpresult /r /scope computer` op `SRV-APP01.contoso.local` laat direct zien welke GPO's zijn toegepast en welke zijn overgeslagen door Security Filtering of een WMI-filter.

```text output
C:\> gpresult /r /scope computer

COMPUTER SETTINGS
------------------
    CN=SRV-APP01,OU=MemberServers,DC=contoso,DC=local
    Last time Group Policy was applied: 09-12-2026 at 15:40:12
    Group Policy was applied from:      SRV-DC01.contoso.local
    Group Policy slow link threshold:   500 kbps
    Domain Name:                        CONTOSO
    Domain Type:                        Windows 2008 or later

    Applied Group Policy Objects
    -----------------------------
        Default Domain Policy
        SRV-SEC-LocalAdmins
        SRV-NET-Firewall-Baseline
        SRV-SEC-RDP-Hardening

    The following GPOs were not applied because they were filtered out
    -------------------------------------------------------------------
        SRV-SEC-SQL-Hardening
            Filtering:  Denied (Security)

        SRV-APP-LegacyWMI
            Filtering:  Denied (WMI Filter)
```

## Veelvoorkomende fouten

- **`gpresult` zonder verhoogde rechten uitvoeren:** Wanneer je `gpresult /r` of `gpresult /h` draait in een niet-elevated terminal, worden de **Computer Settings** niet getoond. Start PowerShell of CMD altijd als administrator om zowel computer- als gebruikersbeleid te zien.
- **Vergeten dat Group Policy Modeling geen lokale GPP-targeting of WMI-queries op de client evalueert:** Modeling simuleert op basis van AD-gegevens op de DC en kan geen lokale bestanden, registerwaarden of dynamische WMI-filters van de echte client lezen; verifieer die altijd met `gpresult` op een pilootsysteem.
- **Firewall blokkeert remote `Get-GPResultantSetOfPolicy`:** Voor externe RSoP-opvraging zijn WMI/RPC-firewallregels (`Windows Management Instrumentation (WMI-In)` en `Remote Event Log Management`) nodig. Gebruik anders `Invoke-Command` in combinatie met lokaal `gpresult /h`.
- **Verkeerde interpretatie van koppelingsvolgorde (`Order`):** Binnen dezelfde OU heeft een GPO met `Order 1` de **hoogste** prioriteit en overschrijft dus `Order 2`, terwijl een GPO op een onderliggende OU normaal gesproken een bovenliggende OU overschrijft (tenzij **Enforced** actief is).

## Controle achteraf

Controleer in het gegenereerde HTML-rapport of via PowerShell of er geen verwerkingsfouten in het GroupPolicy-logboek staan en of de verwachte GPO's bovenaan de prioriteitslijst winnen.

```powershell safe
Get-WinEvent -LogName "Microsoft-Windows-GroupPolicy/Operational" -MaxEvents 10 |
    Where-Object { $_.LevelDisplayName -in @("Error", "Warning") } |
    Select-Object TimeCreated, Id, LevelDisplayName, Message
Test-Path "C:\Temp\RSoP-SRV-APP01.html"
```

Controleer dat het HTML-rapport is aangemaakt, open het tabblad **Summary > Component Status** om te verifiëren dat alle Client-Side Extensions (CSE's) status `Success` rapporteren en dat er geen recente fouten in het GroupPolicy-logboek voorkomen.
