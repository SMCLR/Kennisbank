---
id: servicedesk-account-geblokkeerd-herhalende-lockout-triage
title: Account geblokkeerd en herhalende lockout opsporen op de servicedesk
category: servicedesk
subcategory: Accountbeheer en toegang
description: Gestructureerde triage en bronopsporing in Active Directory en Windows-clientlogboeken wanneer een gebruikersaccount herhaaldelijk geblokkeerd raakt.
kind: troubleshooting
platform: Windows Server 2022/2025 en Active Directory
difficulty: gemiddeld
tech: [Active Directory, PowerShell, Event Viewer, Microsoft Entra ID]
tags: [account lockout, account geblokkeerd, event 4740, pdc emulator, herhalende blokkade, credential manager, wachtwoord wijziging, badpwdcount, active directory, servicedesk triage, entra sign-in logs, cached credentials]
wp: [B1-K1-W2, B1-K1-W3, P2-K1-W3]
related: [aanmelden-domeinverbinding-diagnosepad, topdesk-meldingen-registreren-eerste-tweedelijn, oplossing-documenteren-escaleren, servicedesk-apple-ios-mail-profiel-certificaat-diagnose]
status: practice
errorcodes: []
source: Microsoft Learn Account Lockout Best Practices | https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/manage/troubleshoot/account-lockout | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit diagnosepad wanneer een gebruiker meldt dat het account na ontgrendelen binnen enkele minuten opnieuw geblokkeerd raakt. Alleen het account vrijgeven lost de oorzaak niet op: een apparaat, opgeslagen aanmeldgegeven of actieve sessie blijft dan een oud wachtwoord versturen.

## Veelvoorkomende bronnen van herhalende lockouts

| Bron van blokkade | Waar je dit herkent | Directe eerste actie |
|---|---|---|
| Opgeslagen wachtwoord op laptop | `Caller Computer Name` wijst naar werkplek (bijv. `LAP-0421`) | Windows Referentiebeheer opschonen en gebruiker opnieuw laten aanmelden |
| Vergeten RDP- of VDI-sessie | `Caller Computer Name` is een terminal- of applicatieserver (bijv. `RDS-02`) | Losgekoppelde sessie op die server afmelden |
| Mobiele mailclient of Wi-Fi-profiel | `Caller Computer Name` is een ADFS-, NPS- of Exchange-server | Wachtwoord bijwerken op telefoon of oud mailprofiel verwijderen |
| Geplande taak of Windows-service | Periodieke blokkade op vaste tijden (bijv. elk uur) | Task Scheduler en Services controleren op het gebruikersaccount |
| Aanval of wachtwoord-spray van buitenaf | Entra ID Sign-in logs tonen onbekende IP-adressen en fout `50126` | Beveiligingsincident escaleren en wachtwoord direct resetten |

## Stappenplan voor bronopsporing

1. Controleer op de PDC Emulator de huidige lockout-status en de laatste Event ID `4740` meldingen in het Security-logboek.
2. Noteer de waarde van `Caller Computer Name` in het event: dat is het systeem dat de mislukte aanmelding doorstuurde.
3. Laat de gebruiker op de gemelde werkplek opgeslagen referenties controleren en oude vermeldingen verwijderen.
4. Ontgrendel het account pas nadat de bron is gevonden en verholpen.

```powershell safe
# 1. Vind de PDC Emulator en controleer lockout-status van de gebruiker
$pdc = (Get-ADDomain).PDCEmulator
Get-ADUser -Identity "j.devries" -Server $pdc -Properties LockedOut, LockoutTime, BadPwdCount, LastBadPasswordAttempt |
    Select-Object SamAccountName, LockedOut, BadPwdCount, LastBadPasswordAttempt

# 2. Lees recente Event ID 4740 meldingen (Account was locked out) op de PDC Emulator
Get-WinEvent -ComputerName $pdc -FilterHashtable @{ LogName = 'Security'; Id = 4740 } -MaxEvents 20 |
    Where-Object { $_.Properties[0].Value -eq "j.devries" } |
    Select-Object TimeCreated,
        @{ Name = 'Account'; Expression = { $_.Properties[0].Value } },
        @{ Name = 'CallerComputer'; Expression = { $_.Properties[1].Value } }
```

```powershell change admin
# Op de werkplek van de gebruiker: opgeslagen aanmeldgegevens bekijken en verouderde regel verwijderen
cmdkey /list
cmdkey /delete:Domain:target=SRV-01.contoso.local

# Op de PDC Emulator: account pas ontgrendelen nadat de bron is opgeschoond
Unlock-ADAccount -Identity "j.devries" -Server $pdc
```

> [!VERIFIEER] Voor Event ID `4740` moet `Audit Account Management` ingeschakeld zijn op de domeincontrollers. In hybride omgevingen met Microsoft Entra ID kan een blokkade ook ontstaan via Entra Smart Lockout zonder on-premises AD-lockout; controleer daarom ook de Entra ID Sign-in logs.

## Voorbeeld

```text output
PS C:\> Get-ADUser -Identity "j.devries" -Server DC-01.contoso.local -Properties LockedOut, BadPwdCount, LastBadPasswordAttempt | Format-Table

SamAccountName LockedOut BadPwdCount LastBadPasswordAttempt
-------------- --------- ----------- ----------------------
j.devries           True           5 02-12-2026 09:14:22

PS C:\> Get-WinEvent -ComputerName DC-01.contoso.local -FilterHashtable @{ LogName = 'Security'; Id = 4740 } -MaxEvents 5

TimeCreated          Account    CallerComputer
-----------          -------    --------------
02-12-2026 09:14:22  j.devries  LAP-0421
02-12-2026 08:44:19  j.devries  LAP-0421

PS C:\> cmdkey /list
Target: Domain:target=SRV-01.contoso.local (10.20.10.5)
    Type: Domain Password
    User: CONTOSO\j.devries
```

In dit voorbeeld stuurt werkplek `LAP-0421` via een verouderde vermelding voor `SRV-01.contoso.local` herhaaldelijk het oude wachtwoord mee. Na het verwijderen van die regel met `cmdkey /delete` en het ontgrendelen van het account stopt de blokkade.

## Veelvoorkomende fouten

- Het account direct ontgrendelen zonder de oorzaak op te sporen, waardoor de gebruiker tien minuten later opnieuw belt.
- Alleen Event Viewer bekijken op een willekeurige domeincontroller in plaats van op de PDC Emulator.
- Vergeten te vragen naar secundaire apparaten zoals een zakelijke telefoon, tablet of thuiswerk-RDP-sessie na een wachtwoordwijziging.
- Een leeg veld `Caller Computer Name` negeren; dit duidt vaak op een netwerkdienst, RADIUS/NPS-koppeling of externe koppeling die verder onderzoek vereist.

## Controle achteraf

Controleer na het opschonen van de bron en het ontgrendelen of `LockedOut` op `False` staat en of `BadPwdCount` na 15 minuten normaal gebruik op `0` blijft staan.

```powershell safe
Get-ADUser -Identity "j.devries" -Server (Get-ADDomain).PDCEmulator -Properties LockedOut, BadPwdCount |
    Select-Object SamAccountName, LockedOut, BadPwdCount
```

---
id: servicedesk-nieuwe-laptop-overdracht-gebruiker-checklist
title: Nieuwe laptop uitreiken en overdragen aan een gebruiker
category: servicedesk
subcategory: Werkplekbeheer en uitgifte
description: Praktische checklist en uitgifteprocedure voor het controleren, registreren en overdragen van een nieuwe zakelijke laptop aan een medewerker.
kind: procedure
platform: Windows 11 en Microsoft Intune
difficulty: beginner
tech: [Windows 11, Windows Autopilot, Microsoft Intune, TOPdesk CMDB]
tags: [nieuwe laptop, uitgifte, overdracht, onboarding, autopilot, bitlocker, cmdb registratie, gebruikersacceptatie, bruikleenovereenkomst, mfa, werkplek opleveren, servicedesk checklist]
wp: [B1-K2-W1, B1-K3-W1, P2-K1-W2]
related: [servicedesk-defecte-laptop-tijdelijk-leenapparaat-procedure, servicedesk-telefoon-intune-bedrijfsportaal-inschrijving, topdesk-meldingen-registreren-eerste-tweedelijn, aanmelden-domeinverbinding-diagnosepad]
status: practice
errorcodes: []
source: Microsoft Learn Windows Autopilot Overview | https://learn.microsoft.com/en-us/autopilot/overview | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze checklist bij elke uitgifte van een nieuwe of heruitgegeven laptop aan een medewerker. Zo weet je zeker dat beveiliging, beheer, CMDB-registratie en eerste aanmelding compleet zijn voordat de gebruiker vertrekt.

## Overdrachtschecklist per fase

| Fase | Controlepunt | Bewijs of registratie |
|---|---|---|
| Voorbereiding | Hardware schadevrij, oplader en eventuele docking aanwezig | Serienummer en assettag gecontroleerd |
| Beheer en beveiliging | Entra ID of AD-koppeling actief, Intune compliant, BitLocker versleuteld | Uitvoer van `dsregcmd` en `manage-bde` |
| Software en updates | Basisapplicaties (Office, browser, VPN, antivirus) aanwezig en bijgewerkt | Intune App-status en Windows Update gecontroleerd |
| Eerste aanmelding | Gebruiker meldt zich zelf aan met werkaccount, MFA en Windows Hello | Succesvolle aanmelding + toegang tot OneDrive en e-mail |
| Administratie | Laptop op naam gezet in CMDB en bruikleenverklaring getekend | Ticketnummer en ondertekend ontvangstbewijs in TOPdesk |

## Technische snelle controle voor uitgifte

Voer voor de afspraak of direct na Autopilot-inrichting onderstaande controle uit om te verifiëren dat het apparaat goed is aangemeld en versleuteld.

```powershell safe
# Controleer apparaatnaam, serienummer en TPM-status
Get-CimInstance -ClassName Win32_BIOS | Select-Object PSComputerName, SerialNumber
Get-Tpm | Select-Object TpmPresent, TpmReady

# Controleer Entra ID / domeinkoppeling en BitLocker-versleuteling
dsregcmd /status | Select-String -Pattern "AzureAdJoined|DomainJoined|DeviceName"
manage-bde -status C:
```

## Overdrachtsnotitie voor het ticket en CMDB

Leg de overdracht direct vast in het TOPdesk-ticket en koppel het object in de CMDB.

```text safe
Overdracht nieuwe laptop
- Gebruiker:      s.bakker@contoso.local
- Hostnaam:       LAP-0512
- Assettag:       AST-00512
- Serienummer:    SN-84K29Q1
- Meegeleverd:    USB-C oplader 65W, laptoptas
- Gecontroleerd:  Entra ID Joined, BitLocker actief, OneDrive gesynchroniseerd, MFA ingesteld
- Bruikleen:      Digitaal akkoord op 02-12-2026
```

> [!VERIFIEER] De exacte stappen voor Windows Autopilot, Windows Hello for Business en de opslaglocatie van de BitLocker-herstelsleutel (Intune of Active Directory) verschillen per Windows-editie en organisatiebeleid.

## Voorbeeld

```text output
PS C:\> Get-CimInstance -ClassName Win32_BIOS | Select-Object PSComputerName, SerialNumber

PSComputerName SerialNumber
-------------- ------------
LAP-0512       SN-84K29Q1

PS C:\> dsregcmd /status | Select-String -Pattern "AzureAdJoined|DomainJoined"
        AzureAdJoined : YES
        DomainJoined  : NO

PS C:\> manage-bde -status C:
Volume C: [Windows]
    Conversion Status:    Fully Encrypted
    Percentage Encrypted: 100.0%
    Protection Status:    Protection On
```

De laptop `LAP-0512` is gekoppeld aan Entra ID, volledig versleuteld met BitLocker en klaar voor overdracht aan de gebruiker.

## Veelvoorkomende fouten

- De laptop namens de gebruiker volledig inrichten met een tijdelijk wachtwoord zonder samen MFA en Windows Hello in te stellen.
- Vergeten het asset in de CMDB van `Voorraad` naar `In gebruik` op naam van de medewerker te zetten.
- De laptop meegeven terwijl BitLocker nog op `Protection Off` staat of terwijl de herstelsleutel niet in Intune is opgeslagen.
- Geen korte uitleg geven over OneDrive-synchronisatie, waardoor de gebruiker bestanden alleen lokaal buiten gesynchroniseerde mappen opslaat.

## Controle achteraf

Laat de gebruiker aan de balie één keer vergrendelen en ontgrendelen, verbinding maken met het zakelijke Wi-Fi-netwerk (en zo nodig VPN), en een testmail openen. Controleer daarna in TOPdesk of de assetstatus op `In gebruik` staat en sluit het ticket af.

---
id: servicedesk-defecte-laptop-tijdelijk-leenapparaat-procedure
title: Defecte laptop innemen en tijdelijk leenapparaat uitgeven
category: servicedesk
subcategory: Hardware en assetbeheer
description: Standaardprocedure voor het veilig innemen van een defecte laptop, uitgeven van een leenlaptop en bewaken van gegevens, assets en teruglevering.
kind: procedure
platform: Windows 11 en ITSM
difficulty: beginner
tech: [TOPdesk CMDB, Microsoft Intune, OneDrive, BitLocker]
tags: [defecte laptop, leenlaptop, leenapparaat, loaner, hardware defect, rma, assetbeheer, cmdb, data back-up, onedrive synchronisatie, innameprocedure, servicedesk]
wp: [B1-K1-W2, B1-K2-W2, P2-K1-W2]
related: [servicedesk-nieuwe-laptop-overdracht-gebruiker-checklist, topdesk-meldingen-registreren-eerste-tweedelijn, topdesk-sla-statussen-doorlooptijd-bewaken, itil-incident-probleem-wijziging]
status: practice
errorcodes: []
source: ITIL 4 IT Asset Management Practice Guide | https://www.axelos.com/certifications/itil-service-management | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure wanneer een zakelijke laptop uitvalt of voor reparatie moet worden opgestuurd en de medewerker direct door moet kunnen werken met een tijdelijk leenapparaat. Zo voorkom je dataverlies, kwijtgeraakte hardware en onduidelijkheid over de reparatiestatus.

## Fasen van inname tot retour

| Stap | Actie op defecte laptop | Actie op tijdelijk leenapparaat |
|---|---|---|
| 1. Intake en triage | Defect verifiëren, zichtbare schade fotograferen en serienummer noteren | Controleren of een bijgewerkte leenlaptop beschikbaar is |
| 2. Databehoud | Indien opstartbaar: OneDrive-sync en lokale map `Downloads` controleren | Gebruiker laten aanmelden zodat OneDrive en profiel direct beschikbaar zijn |
| 3. Registratie | CMDB-status op `In reparatie` zetten en RMA-aanvraag starten | Leenapparaat koppelen aan gebruiker en ticket met einddatum van bruikleen |
| 4. Overdracht terug | Gerepareerde laptop testen en samen met gebruiker controleren | Leenapparaat innemen, fysiek nakijken en via Intune opschonen (Wipe) |

## Controle van lokale bestanden en schijf voor reparatie

Start de defecte laptop nog op, controleer dan voor inname de BitLocker-status, schijfgezondheid en eventuele niet-gesynchroniseerde mappen buiten OneDrive.

```powershell safe
# Controleer fysieke schijfgezondheid en BitLocker-status
Get-PhysicalDisk | Select-Object FriendlyName, MediaType, HealthStatus, OperationalStatus
manage-bde -status C:

# Controleer grootte van veelvergeten lokale mappen in het gebruikersprofiel
$userPath = "C:\Users\m.bakker"
Get-ChildItem -Path "$userPath\Downloads", "$userPath\Desktop" -ErrorAction SilentlyContinue |
    Measure-Object -Property Length -Sum |
    Select-Object Count, @{ Name = 'SizeMB'; Expression = { [math]::Round($_.Sum / 1MB, 2) } }
```

## Registratiesjabloon voor inname en bruikleen

```text safe
Inname defecte laptop en uitgifte leenapparaat
- Ticketnummer:     I2612-0148
- Gebruiker:        m.bakker@contoso.local
- Defect apparaat:  LAP-0318 (SN-71M92P4) - Status: In reparatie
- Omschrijving:     Beeldscherm flikkert en USB-C laadpoort maakt geen contact
- Meegeleverd:      Alleen laptop (oplader bij gebruiker gebleven)
- Datastatus:       OneDrive volledig gesynchroniseerd; Downloads gecontroleerd
- Leenapparaat:     LOAN-014 (SN-90X44K8) + 65W USB-C oplader
- Verwachte retour: 16-12-2026
```

> [!VERIFIEER] Controleer het geldende garantie- en RMA-contract van de leverancier (zoals on-site service of Keep Your Hard Drive) en het interne beveiligingsbeleid voordat je een apparaat met opslagmedium opstuurt.

## Voorbeeld

```text output
PS C:\> Get-PhysicalDisk | Select-Object FriendlyName, HealthStatus, OperationalStatus

FriendlyName             HealthStatus OperationalStatus
------------             ------------ -----------------
NVMe Micron 2450 512GB   Healthy      OK

PS C:\> manage-bde -status C:
Volume C: [Windows]
    Conversion Status:    Fully Encrypted
    Protection Status:    Protection On

[TOPdesk registratie I2612-0148]
Asset LAP-0318  -> Status gewijzigd naar: In reparatie (RMA-88412)
Asset LOAN-014  -> Uitgeleend aan: m.bakker@contoso.local (retour uiterlijk 16-12-2026)
```

Omdat de SSD versleuteld is met BitLocker en OneDrive up-to-date is, kan `LAP-0318` veilig naar de leverancier terwijl de gebruiker direct verder werkt op `LOAN-014`.

## Veelvoorkomende fouten

- Een leenapparaat meegeven zonder registratie in de CMDB of zonder retourdatum, waardoor leenlaptops uit beeld raken.
- Vergeten te controleren of de oplader, dongle of USB-ontvanger van de muis bij de defecte laptop is ingeleverd.
- Een leenapparaat na terugkeer direct aan een volgende gebruiker uitlenen zonder Intune Wipe of herinstallatie.
- De gebruiker niet vooraf waarschuwen dat een reparatiecentrum de schijf standaard kan wissen tijdens een RMA-traject.

## Controle achteraf

Controleer in TOPdesk of zowel het defecte object (`In reparatie`) als het leenapparaat (`Uitgeleend`) correct op het ticket staan en of een opvolgdatum is ingesteld. Voer na inname van het leenapparaat altijd een Intune `Wipe` uit zodat het apparaat schoon terug in de leenpool komt.

---
id: servicedesk-telefoon-intune-bedrijfsportaal-inschrijving
title: Zakelijke of BYOD-telefoon inschrijven met Intune Bedrijfsportaal
category: servicedesk
subcategory: Mobiel apparaatbeheer
description: Begeleidingsprocedure voor het inschrijven van een iOS- of Android-telefoon in Microsoft Intune via de Bedrijfsportaal-app en het oplossen van inschrijffouten.
kind: procedure
platform: iOS, Android en Microsoft Intune
difficulty: gemiddeld
tech: [Microsoft Intune, Intune Bedrijfsportaal, Microsoft Entra ID, Conditional Access]
tags: [intune, bedrijfsportaal, company portal, mdm inschrijving, mobile device management, ios enrollment, android werkprofiel, compliance, conditional access, mam, byod, servicedesk]
wp: [B1-K2-W1, B1-K3-W1, P2-K1-W2]
related: [servicedesk-apple-ios-mail-profiel-certificaat-diagnose, servicedesk-nieuwe-laptop-overdracht-gebruiker-checklist, email-outlook-problemen-diagnosepad, oplossing-documenteren-escaleren]
status: official
errorcodes: []
source: Microsoft Learn Device Enrollment Guide for Intune | https://learn.microsoft.com/en-us/mem/intune/enrollment/device-enrollment | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure wanneer een medewerker een nieuwe iPhone of Android-telefoon wil aanmelden voor zakelijke e-mail, Teams en apps via Microsoft Intune Bedrijfsportaal. De procedure helpt je de juiste voorwaarden vooraf te controleren en de compliance-status direct te verifiëren.

## Verschillen tussen iOS en Android bij inschrijving

| Onderdeel | iOS of iPadOS | Android (werkprofiel) |
|---|---|---|
| Benodigde app | Intune Bedrijfsportaal (en vaak Microsoft Authenticator) | Intune Bedrijfsportaal |
| Installatie van beheer | Beheerprofiel downloaden en handmatig installeren via `Instellingen` | Automatische aanmaak van een gescheiden Android Werkprofiel |
| Scheiding werk en privé | Zakelijke data beheerd op app- en profielniveau | Aparte werk-apps herkenbaar aan een koffericoon |
| Veelvoorkomende blokkade | Profiel wel gedownload maar niet geïnstalleerd in Instellingen | Onvoldoende opslagruimte of oude Android-versie buiten compliance |

## Voorwaarden en stappenplan voor inschrijving

1. Controleer in het Microsoft 365- of Intune-beheercentrum of de gebruiker een geldige Intune-licentie heeft en de maximale apparaatlimiet niet heeft bereikt.
2. Controleer of het besturingssysteem (iOS/Android) voldoet aan de minimale versie uit het compliance-beleid en of schermvergrendeling is ingesteld.
3. Laat de gebruiker de app `Intune Bedrijfsportaal` installeren vanuit de App Store of Google Play Store en aanmelden met het zakelijke account + MFA.
4. Volg op iOS de stap om het gedownloade beheerprofiel te installeren via `Instellingen → Algemeen → VPN en apparaatbeheer`. Volg op Android de wizard om het werkprofiel aan te maken.
5. Wacht tot de status in Bedrijfsportaal op `Toegang toegestaan` (Compliant) staat voordat je Outlook en Teams opent.

```powershell safe
# Controleer de inschrijving en compliance-status via Microsoft Graph PowerShell
Connect-MgGraph -Scopes "DeviceManagementManagedDevices.Read.All"

Get-MgDeviceManagementManagedDevice -Filter "userPrincipalName eq 's.jansen@contoso.local'" |
    Select-Object DeviceName, OperatingSystem, OsVersion, ComplianceState, LastSyncDateTime, EnrolledDateTime
```

> [!VERIFIEER] Afhankelijk van het organisatiebeleid en licentietype gebruiken BYOD-telefoons soms alleen Intune App Protection Policies (MAM zonder MDM-inschrijving) in plaats van volledige apparaatinschrijving. Controleer de lokale werkafspraak voordat je een privétoestel volledig inschrijft.

## Voorbeeld

```text output
PS C:\> Get-MgDeviceManagementManagedDevice -Filter "userPrincipalName eq 's.jansen@contoso.local'" | Format-Table

DeviceName            OperatingSystem OsVersion ComplianceState LastSyncDateTime
----------            --------------- --------- --------------- ----------------
iPhone van S. Jansen  iOS             18.2      compliant       02-12-2026 10:12:04
```

Het toestel is correct ingeschreven, draait op een ondersteunde iOS-versie en staat op `compliant`, waardoor Conditional Access toegang tot Outlook en Teams vrijgeeft.

## Veelvoorkomende fouten

- Op iOS stoppen na het downloaden van het profiel zonder het profiel daadwerkelijk te installeren onder `VPN en apparaatbeheer`.
- Oude, niet meer gebruikte telefoons laten staan op het account van de gebruiker waardoor de Intune-apparaatlimiet (vaak 5 of 10 toestellen) wordt overschreden.
- Vergeten Microsoft Authenticator te installeren op iOS wanneer een broker-app vereist is voor Conditional Access en SSO.
- Direct na inschrijving concluderen dat toegang stuk is, terwijl de eerste compliance-evaluatie 5 tot 15 minuten kan duren.

## Controle achteraf

Controleer in Intune of het toestel op `Compliant` staat, laat de gebruiker één testbericht in Outlook of Teams openen en verifieer dat het toestel vergrendelt met pincode of biometrie.

```powershell safe
Get-MgDeviceManagementManagedDevice -Filter "userPrincipalName eq 's.jansen@contoso.local'" |
    Select-Object DeviceName, ComplianceState, ManagementAgent, JailBroken
```

---
id: servicedesk-apple-ios-mail-profiel-certificaat-diagnose
title: Apple iOS e-mailprofiel en certificaatfouten diagnosticeren
category: servicedesk
subcategory: E-mail en mobiel
description: Diagnosepad voor het oplossen van verbindings-, authenticatie- en certificaatfouten bij zakelijke e-mailprofielen op iPhone en iPad.
kind: troubleshooting
platform: iOS, iPadOS en Exchange Online
difficulty: gevorderd
tech: [Apple iOS, Exchange ActiveSync, Microsoft Intune, SCEP-certificaten]
tags: [ios mail, iphone mail werkt niet, mdm mailprofiel, certificaat ongeldig, kan serveridentiteit niet verifiëren, exchange activesync, modern authentication, oauth, scep certificaat, intune profiel, servicedesk, troubleshooting]
wp: [B1-K1-W2, B1-K1-W3, P2-K1-W3]
related: [servicedesk-telefoon-intune-bedrijfsportaal-inschrijving, email-outlook-problemen-diagnosepad, servicedesk-account-geblokkeerd-herhalende-lockout-triage, oplossing-documenteren-escaleren]
status: practice
errorcodes: []
source: Apple Platform Deployment MDM Mail and Certificate Payloads | https://support.apple.com/guide/deployment/welcome/web | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit diagnosepad wanneer de standaard Apple Mail-app op een iPhone of iPad geen e-mail meer ophaalt, herhaaldelijk om een wachtwoord vraagt of een certificaatwaarschuwing toont. Zo bepaal je snel of de oorzaak zit in het MDM-profiel, een verlopen certificaat of een geblokkeerde Exchange-koppeling.

## Foutmeldingen op iOS herkennen en herleiden

| Melding op iPhone of iPad | Waarschijnlijke oorzaak | Eerste controle |
|---|---|---|
| `Kan serveridentiteit niet verifiëren` | Verlopen TLS-certificaat, ontbrekende root-CA of captive portal op Wi-Fi | Test via 4G/5G en controleer geïnstalleerde rootcertificaten |
| `Kan e-mail niet ophalen` of wachtwoordlus | Verouderd wachtwoord, verlopen OAuth-token of Basic Auth uitgeschakeld | Controleer Modern Auth en Intune-compliance van het toestel |
| `Accountfout` op beheerd mailprofiel | Intune-mailprofiel of gekoppeld SCEP/PKCS-clientcertificaat is verlopen | Controleer profielstatus in Intune en vervaldatum van het certificaat |
| Geen nieuwe mail maar geen foutmelding | Exchange ActiveSync in quarantaine of geblokkeerd door Conditional Access | Controleer `DeviceAccessState` in Exchange Online en Entra Sign-in logs |

## Diagnosepad stap voor stap

1. Sluit eerst netwerkstoringen uit: laat de gebruiker Wi-Fi uitschakelen en over 4G/5G testen (een openbaar Wi-Fi-portaal veroorzaakt vaak certificaatwaarschuwingen).
2. Controleer op het toestel via `Instellingen → Algemeen → VPN en apparaatbeheer` of het MDM-beheerprofiel, het e-mailprofiel en de benodigde root- en clientcertificaten aanwezig en nog geldig zijn.
3. Controleer via `Instellingen → Algemeen → Info → Certificaatvertrouwensinstellingen` of interne rootcertificaten volledig vertrouwd worden (alleen bij eigen PKI of on-premises Exchange).
4. Controleer de status van het mobiele apparaat in Exchange Online en verifieer indien van toepassing de servercertificaatketen.

```powershell safe
# Controleer mobiele Exchange-koppeling en toegangsstatus van de gebruiker
Connect-ExchangeOnline -ShowBanner:$false

Get-MobileDevice -Mailbox "p.visser@contoso.local" |
    Select-Object DeviceModel, DeviceOS, DeviceAccessState, DeviceAccessStateReason

Get-MobileDeviceStatistics -Mailbox "p.visser@contoso.local" |
    Select-Object DeviceModel, FirstSyncTime, LastSuccessSync, Status
```

```bash safe
# Controleer geldigheid en certificaatketen van een eigen mailserver (bijv. on-premises of hybride)
openssl s_client -connect mail.contoso.local:443 -servername mail.contoso.local -showcerts </dev/null 2>/dev/null |
    openssl x509 -noout -subject -issuer -dates
```

> [!VERIFIEER] Exchange Online ondersteunt geen Basic Authentication meer voor Exchange ActiveSync; Apple Mail vereist OAuth (Modern Authentication) of een door Intune uitgerold profiel met OAuth/certificaatauthenticatie. Exacte menunamen op iOS kunnen per iOS-versie licht afwijken.

## Voorbeeld

```text output
PS C:\> Get-MobileDevice -Mailbox "p.visser@contoso.local" | Format-Table

DeviceModel DeviceOS DeviceAccessState DeviceAccessStateReason
----------- -------- ----------------- -----------------------
iPhone15,2  iOS 18.2 Allowed           Global

PS C:\> Get-MobileDeviceStatistics -Mailbox "p.visser@contoso.local" | Select-Object DeviceModel, LastSuccessSync, Status

DeviceModel : iPhone15,2
LastSuccessSync : 29-11-2026 16:41:09
Status : DeviceOk

$ openssl s_client -connect mail.contoso.local:443 -servername mail.contoso.local </dev/null 2>/dev/null | openssl x509 -noout -subject -issuer -dates
subject=CN = mail.contoso.local
issuer=CN = CONTOSO-ISSUING-CA
notBefore=Dec  1 08:00:00 2025 GMT
notAfter=Nov 30 08:00:00 2026 GMT
```

In dit voorbeeld is `DeviceAccessState` in orde, maar het TLS-certificaat op `mail.contoso.local` (`10.20.10.5`) is op 30 november 2026 verlopen. De melding `Kan serveridentiteit niet verifiëren` stopt zodra het servercertificaat is vernieuwd.

## Veelvoorkomende fouten

- De gebruiker op `Ga door` of `Vertrouw` laten tikken bij een onbekende certificaatwaarschuwing zonder de vingerafdruk en uitgever te controleren.
- Een door Intune beheerd e-mailprofiel handmatig proberen te verwijderen op de telefoon terwijl dit via Intune opnieuw moet worden gesynchroniseerd of toegewezen.
- Vergeten te controleren of het probleem alleen in Apple Mail optreedt of ook in de Microsoft Outlook-app en webmail.
- Een verlopen SCEP-clientcertificaat of onjuiste systeemtijd op de iPhone over het hoofd zien tijdens het testen.

## Controle achteraf

Forceer na het vernieuwen van het certificaat of profiel een synchronisatie in Intune Bedrijfsportaal, open Apple Mail en controleer of `LastSuccessSync` bijwerkt naar het huidige tijdstip.

```powershell safe
Get-MobileDeviceStatistics -Mailbox "p.visser@contoso.local" |
    Select-Object DeviceModel, LastSuccessSync, DeviceAccessState
```
