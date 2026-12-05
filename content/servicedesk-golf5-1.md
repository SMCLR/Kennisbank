---
id: servicedesk-macbook-macos-bedrijfsnetwerk-wifi-certificaat
title: MacBook verbinden met bedrijfsnetwerk (802.1X Wi-Fi en certificaat)
category: servicedesk
subcategory: macOS en Netwerk
description: Stappenplan om op macOS problemen met 802.1X bedrijfs-Wi-Fi, MDM-profielen en vertrouwde certificaten op te lossen.
kind: troubleshooting
platform: macOS 14/15
difficulty: gemiddeld
tech: [macOS, 802.1X, Wi-Fi, X.509, MDM]
tags: [macos, macbook, wifi, 802.1x, radius, certificaat, sleutelhanger, keychain, mdm, profiel, eap-tls, bedrijfsnetwerk]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W2]
related: [geen-internet-diagnosepad, dns-werkt-niet-diagnosepad, servicedesk-macos-outlook-teams-cache-herstellen, oplossing-documenteren-escaleren]
status: practice
errorcodes: []
source: Apple Platform Deployment - 802.1X en certificaten | https://support.apple.com/guide/deployment/welcome/web | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit stappenplan wanneer een MacBook geen verbinding maakt met het zakelijke WPA2/WPA3-Enterprise Wi-Fi-netwerk (802.1X), steeds om wachtwoorden vraagt of een certificaatmelding toont. Dit komt vaak voor na een wachtwoordwijziging, een verlopen RADIUS-certificaat of een ontbrekend MDM-profiel.

## Diagnose-overzicht

| Symptoom | Waarschijnlijke oorzaak | Eerste controle |
| :--- | :--- | :--- |
| Pop-up `Certificaat verifiëren` blijft terugkomen | Root-CA of RADIUS-certificaat niet vertrouwd | Controleer vertrouwensinstelling in Sleutelhangertoegang |
| Direct melding `Authenticatie mislukt` | Verouderd wachtwoord in sleutelhanger of verkeerd profiel | Controleer MDM-profiel en oude 802.1X-inloggegevens |
| Wel Wi-Fi-icoon, geen interne websites | Verkeerd VLAN (gastennetwerk) of ontbrekend clientcertificaat | Controleer IP-adres, subnet en DNS-servers |
| Netwerk verdwijnt of schakelt naar privé-hotspot | Voorkeursnetwerk niet bovenaan of `Privé-Wi-Fi-adres` actief | Controleer netwerkvolgorde en MAC-randomisatie |

> [!VERIFIEER] De menupaden in Systeeminstellingen verschillen tussen macOS Ventura/Sonoma (13/14) en macOS Sequoia (15), en per MDM-oplossing (Intune, Jamf Pro of Kandji) kan het Wi-Fi-profiel vergrendeld zijn voor lokale wijzigingen.

## Stappen en commando's

1. Controleer eerst of het MDM-profiel met het Wi-Fi- en CA-certificaat op de MacBook aanwezig is en wanneer het systeem laatst is gesynchroniseerd.
2. Controleer welk Wi-Fi-netwerk actief is, welk IP-adres de MacBook krijgt en welke certificaten in de systeemsleutelhanger staan.

```bash safe
# Controleer actieve Wi-Fi-verbinding, IP-adres en DNS
networksetup -getairportnetwork en0
ipconfig getifaddr en0
scutil --dns | head -n 20

# Controleer geïnstalleerde MDM-configuratieprofielen en certificaten
profiles status -type enrollment
security find-certificate -a -c "contoso" /Library/Keychains/System.keychain
```

3. Wanneer de gebruiker onlangs het domeinwachtwoord heeft gewijzigd en het oude wachtwoord vastzit, verwijder dan het opgeslagen voorkeursnetwerk en laat de MacBook opnieuw verbinden. Gebruik bij een vergrendeld MDM-profiel eerst een hernieuwde synchronisatie via het Bedrijfsportal of Jamf.

```bash change admin
# Verwijder voorkeursnetwerk en schakel Wi-Fi opnieuw in
sudo networksetup -removepreferredwirelessnetwork en0 "Contoso-Corp"
sudo networksetup -setairportpower en0 off
sudo networksetup -setairportpower en0 on

# Forceer vernieuwing van MDM-profielen (indien ondersteund)
sudo profiles renew -type enrollment
```

4. Controleer bij handmatige EAP-PEAP- of EAP-TLS-configuratie in `Sleutelhangertoegang` (`Systeem`) of het interne Root-CA-certificaat (`Contoso-Root-CA`) op `Vertrouw altijd` staat voor `EAP` en `SSL`.

## Voorbeeld

Een medewerker op `MAC-042` meldt dat de Wi-Fi-verbinding met `Contoso-Corp` na een certificaatvernieuwing op `NPS-01.contoso.local` direct wegvalt. De servicedeskmedewerker controleert de status via Terminal:

```text output
$ networksetup -getairportnetwork en0
Current Wi-Fi Network: Contoso-Corp
$ ipconfig getifaddr en0
10.20.10.42
$ profiles status -type enrollment
Enrolled via DEP: Yes
MDM enrollment: Yes (User Approved)
$ security find-certificate -c "Contoso-Root-CA" -p /Library/Keychains/System.keychain | openssl x509 -noout -subject -dates
subject=CN=Contoso-Root-CA, DC=contoso, DC=local
notBefore=Jan 10 08:00:00 2024 GMT
notAfter=Jan 10 08:00:00 2029 GMT
```

Na het vernieuwen van het MDM-profiel ontvangt de MacBook het bijgewerkte RADIUS-vertrouwensprofiel en krijgt het apparaat direct een geldig bedrijfs-IP (`10.20.10.42`).

## Veelvoorkomende fouten

- Het gebruikerscertificaat handmatig importeren in de `Inloggen`-sleutelhanger terwijl het MDM-profiel het certificaat uit de `Systeem`-sleutelhanger verwacht.
- Blind op `Ga door` klikken bij een certificaatwaarschuwing zonder de servernaam (zoals `nps-01.contoso.local`) en vingerafdruk te controleren, wat risico geeft op evil-twin-aanvallen.
- Vergeten om `Privé-Wi-Fi-adres` (MAC-randomisatie) per zakelijk SSID uit te schakelen wanneer de netwerktoegangscontrole op vast MAC-adres filtert.
- Een verouderd wachtwoord in Sleutelhangertoegang laten staan, waardoor het Active Directory-account van de gebruiker steeds blokkeert door mislukte herhaalpogingen.

## Controle achteraf

Verifieer dat de MacBook een zakelijk IP-adres heeft, interne DNS-namen kan omzetten en zonder certificaatmelding herverbindt na een herstart van Wi-Fi.

```bash safe
ipconfig getifaddr en0
nslookup SRV-01.contoso.local
ping -c 3 10.20.10.5
```
---
id: servicedesk-macos-outlook-teams-cache-herstellen
title: Outlook en Microsoft Teams cache herstellen op macOS
category: servicedesk
subcategory: macOS en Werkplekapplicaties
description: Procedure voor het veilig opschonen van lokale cachebestanden en verouderde aanmeldtokens van Outlook en Teams op macOS.
kind: procedure
platform: macOS 14/15
difficulty: beginner
tech: [macOS, Microsoft Outlook, Microsoft Teams, Microsoft 365]
tags: [macos, outlook, teams, cache, wissen, herstellen, aanmeldprobleem, synchronisatie, keychain, sleutelhanger, microsoft 365, werkplek]
wp: [B1-K2-W1, B1-K2-W2, B1-K3-W1]
related: [email-outlook-problemen-diagnosepad, servicedesk-macbook-macos-bedrijfsnetwerk-wifi-certificaat, servicedesk-outlook-regels-spamfilter-veilige-afzenders, topdesk-meldingen-registreren-eerste-tweedelijn]
status: practice
errorcodes: []
source: Microsoft Learn - Teams en Outlook cache op macOS | https://learn.microsoft.com/en-us/microsoftteams/troubleshoot/teams-administration/clear-teams-cache | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure wanneer Microsoft Outlook of de nieuwe Microsoft Teams-client op macOS vastloopt, e-mails of chatberichten niet meer synchroniseert, een wit scherm toont of in een aanmeldlus blijft hangen.

## Overzicht van cachelocaties

| Applicatie | Map of onderdeel | Effect van opschonen |
| :--- | :--- | :--- |
| Nieuwe Teams (v2) | `~/Library/Containers/com.microsoft.teams2` | Verwijdert lokale webcache en app-status; gebruiker meldt opnieuw aan |
| Nieuwe Teams (gedeeld) | `~/Library/Group Containers/UBF8T346G9.com.microsoft.teams` | Herstelt corrupte vergader- en profielcache |
| Outlook voor Mac | `~/Library/Group Containers/UBF8T346G9.Office/Outlook/Outlook 15 Profiles` | Alleen gebruiken bij volledig profielherstel (lokaal opgeslagen mappen eerst veiligstellen) |
| Office-aanmeldtokens | Sleutelhangertoegang (`Inloggen`) | Verhelpt blijvende aanmeldlussen na wachtwoord- of MFA-reset |

> [!VERIFIEER] Controleer vóór het verwijderen van Outlook-profielbestanden altijd of de gebruiker lokale mappen (`Op mijn computer`) gebruikt. Cloudpostvakken op Exchange Online synchroniseren automatisch terug, maar lokale mappen gaan zonder export definitief verloren.

## Procedure

1. Sluit eerst Outlook en Teams volledig af zodat er geen bestanden vergrendeld blijven. Controleer met `pgrep` of alle achtergrondprocessen zijn gestopt.

```bash change
# Sluit Teams en Outlook netjes af
osascript -e 'quit app "Microsoft Teams"'
osascript -e 'quit app "Microsoft Outlook"'
sleep 2

# Controleer of er nog processen draaien
pgrep -fl "Teams|Outlook"
```

2. Maak bij Teams een schone cache-reset door de cachemappen weg te halen (of eerst te hernoemen naar `.bak` als veilige stap).

```bash change
# Verwijder lokale cache van de nieuwe Microsoft Teams-client op macOS
rm -rf ~/Library/Group\ Containers/UBF8T346G9.com.microsoft.teams
rm -rf ~/Library/Containers/com.microsoft.teams2/Data/Library/Application\ Support/Microsoft/MSTeams
```

3. Kies voor Outlook eerst de ingebouwde lichtste optie: open Outlook, klik met rechts op het betreffende postvak of de map, kies `Eigenschappen` en klik op `Cache leegmaken` (of kies bij de nieuwe Outlook voor Mac: `Help` -> `Cache wissen` / `Account opnieuw instellen`).
4. Verwijder bij aanhoudende aanmeldproblemen de verouderde Microsoft-tokens uit de sleutelhanger `Inloggen` via `Sleutelhangertoegang` (zoek op `Microsoft`, `ADAL`, `Exchange` en `Office`) of voer het onderstaande controlecommando uit.

```bash safe
# Bekijk opgeslagen Microsoft-sleutelhangeritems in de gebruikerssleutelhanger
security dump-keychain ~/Library/Keychains/login.keychain-db | grep -E "Microsoft|ADAL|OneAuth" | head -n 20
```

## Voorbeeld

Gebruiker `m.devries@contoso.local` op `MAC-018` ziet in Teams geen nieuwe kanaalberichten meer en krijgt in Outlook foutmeldingen bij het vernieuwen van de agenda. Na het afsluiten van de apps en het legen van de Teams-cache ziet de terminaluitvoer er als volgt uit:

```text output
$ pgrep -fl "Teams|Outlook"
(geen uitvoer - beide applicaties zijn volledig afgesloten)
$ ls -ld ~/Library/Group\ Containers/UBF8T346G9.com.microsoft.teams
ls: /Users/mdevries/Library/Group Containers/UBF8T346G9.com.microsoft.teams: No such file or directory
$ open -a "Microsoft Teams"
$ open -a "Microsoft Outlook"
```

Na het herstarten vraagt Microsoft 365 eenmalig om aanmelding met MFA; binnen twee minuten zijn chatgeschiedenis, e-mails en agenda weer actueel.

## Veelvoorkomende fouten

- De cachemap verwijderen terwijl Teams of Outlook nog op de achtergrond in de menubalk draait, waardoor de map direct opnieuw corrupt wordt weggeschreven.
- De volledige map `UBF8T346G9.Office` verwijderen zonder back-up, waarmee ook lokale Outlook-handtekeningen, sjablonen en `Op mijn computer`-mappen verdwijnen.
- Alleen de oude Teams Classic-map (`~/Library/Application Support/Microsoft/Teams`) legen terwijl de MacBook al de nieuwe Teams v2-client draait.
- Vergeten om na een wachtwoordreset ook de sleutelhangeritems te controleren, waardoor Outlook blijft hangen op een verlopen OAuth-token.

## Controle achteraf

Start Teams en Outlook opnieuw, meld aan met het werkaccount en controleer:
- In Teams verschijnt de actuele aanwezigheidsstatus en laden recente chat- en kanaalberichten direct.
- In Outlook staat onderin de statusbalk `Verbonden met Exchange` en komt een verzonden testmail naar het eigen adres binnen enkele seconden binnen.
---
id: servicedesk-iphone-android-werkprofiel-intune-verwijderen
title: Werkprofiel en Intune-koppeling verwijderen op iPhone en Android
category: servicedesk
subcategory: Mobiel Beheer (MDM)
description: Veilige werkwijze om zakelijke gegevens, het werkprofiel en de Intune-registratie van iOS- en Android-toestellen te verwijderen.
kind: procedure
platform: iOS / Android / Microsoft Intune
difficulty: gemiddeld
tech: [Microsoft Intune, iOS, Android Enterprise, Entra ID]
tags: [intune, mdm, werkprofiel, iphone, ios, android, bedrijfsportal, company portal, retire, wipe, offboarding, byod]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W2]
related: [aanmelden-domeinverbinding-diagnosepad, servicedesk-macbook-macos-bedrijfsnetwerk-wifi-certificaat, topdesk-meldingen-registreren-eerste-tweedelijn, oplossing-documenteren-escaleren]
status: practice
errorcodes: []
source: Microsoft Learn - Apparaten verwijderen in Microsoft Intune | https://learn.microsoft.com/en-us/mem/intune/remote-actions/devices-wipe | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure wanneer een medewerker uit dienst gaat, overstapt op een nieuwe telefoon of een privétoestel (BYOD) wil ontkoppelen van het bedrijfsnetwerk. Zo verwijder je zakelijke e-mail, certificaten en bedrijfsapps zonder onbedoeld privégegevens te wissen.

## Keuze van Intune-actie

| Actie in Intune | Wat wordt verwijderd? | Privégegevens behouden? | Gebruik bij |
| :--- | :--- | :--- | :--- |
| `Retire` (Buiten gebruik stellen) | Zakelijk werkprofiel, MDM-profiel, zakelijke apps en e-mail | Ja | BYOD-toestellen en geplande ontkoppeling |
| `Wipe` (Wissen) | Volledige fabrieksreset van het hele toestel | Nee | Bedrijfseigendom bij diefstal, verlies of heruitgifte |
| `Delete` (Verwijderen) | Verwijdert het apparaatrecord uit Intune (na eerst `Retire`) | Ja (toestel zelf blijft lokaal staan tot volgende check-in) | Opschonen van inactieve apparaten |
| `App Selective Wipe` | Alleen bedrijfsdata binnen beheerde MAM-apps (Outlook, Teams) | Ja | Toestellen zonder volledige MDM-inschrijving (MAM-WE) |

> [!VERIFIEER] Controleer in Microsoft Intune altijd eerst het veld `Ownership` (`Personal` vs. `Corporate`). Voer nooit een `Wipe` uit op een persoonlijk toestel (BYOD), tenzij expliciet gedocumenteerd en geautoriseerd door security en gebruiker.

## Stappenplan (Intune en lokaal op het toestel)

1. Controleer in het Microsoft Intune-beheercentrum (`Devices` -> `All devices`) of via Microsoft Graph PowerShell de eigendomsstatus en laatste synchronisatie van het toestel.

```powershell safe
# Verbind met Microsoft Graph (alleen lezen) en controleer toestelgegevens
Connect-MgGraph -Scopes "DeviceManagementManagedDevices.Read.All"
Get-MgDeviceManagementManagedDevice -Filter "userPrincipalName eq 'j.bakker@contoso.local'" |
  Select-Object DeviceName, OperatingSystem, ManagedDeviceOwnerType, ComplianceState, LastSyncDateTime
```

2. Voer voor een privétoestel in Intune de actie `Retire` uit (of via PowerShell met de juiste beheerrechten):

```powershell change admin
# Alleen voor vooraf gecontroleerd BYOD-toestel (vervang het ManagedDeviceId)
Invoke-MgRetireDeviceManagementManagedDevice -ManagedDeviceId "4a7e9c12-11b0-4f32-9a10-000000000042"
```

3. Begeleid de gebruiker bij lokale verwijdering als het toestel offline is of het profiel handmatig verwijderd moet worden:
   - **iPhone (iOS):** Open `Instellingen` -> `Algemeen` -> `VPN en apparaatbeheer` -> tik op het `Beheerprofiel` (`Contoso MDM`) -> kies `Beheer verwijderen` en bevestig met de toegangscode. Verwijder daarna de app `Bedrijfsportal`.
   - **Android (Werkprofiel):** Open `Instellingen` -> `Wachtwoorden en accounts` (of `Google` -> `Werkprofiel`) -> tabblad `Werk` -> tik op `Werkprofiel verwijderen` -> bevestig met `Verwijderen`. Verwijder daarna `Intune-bedrijfsportal`.

## Voorbeeld

Medewerker `j.bakker@contoso.local` stapt over op een nieuwe telefoon en wil het werkprofiel van zijn privé-iPhone verwijderen. De servicedesk controleert eerst het eigendomstype in Intune:

```text output
DeviceName              : iPhone-JBakker
OperatingSystem         : iOS
ManagedDeviceOwnerType  : personal
ComplianceState         : compliant
LastSyncDateTime        : 2026-12-02 09:42:18

Status na actie Retire:
Actie 'Retire' verzonden naar iPhone-JBakker (Personal).
Werkprofiel, Wi-Fi-certificaat en zakelijke Outlook-gegevens zijn verwijderd; privéfoto's en apps zijn behouden.
```

## Veelvoorkomende fouten

- Per ongeluk `Wipe` kiezen in plaats van `Retire` op een BYOD-toestel, waardoor alle privéfoto's, contacten en apps van de medewerker direct gewist worden.
- Alleen de app `Bedrijfsportal` van het startscherm verwijderen zonder het MDM-beheerprofiel of Android-werkprofiel te verwijderen; zakelijke certificaten en beleidsregels blijven dan actief.
- Bij een uitdiensttreding vergeten om in Entra ID ook de actieve aanmeldsessies in te trekken (`Revoke sessions`), waardoor tokens in losse apps nog korte tijd geldig kunnen blijven.
- Een bedrijfstoestel met Apple `Activation Lock` (`Zoek mijn iPhone`) wissen zonder eerst de gebruiker te laten uitloggen uit iCloud of de Activation Lock-bypasscode op te slaan.

## Controle achteraf

Controleer op het toestel en in Microsoft Intune dat:
- Op iOS geen `Beheerprofiel` meer zichtbaar is onder `VPN en apparaatbeheer`, en op Android geen tabblad `Werk` met het aktetas-icoon meer bestaat.
- In Intune de status van de `Retire`-actie op `Completed` staat en het toestel bij de volgende controle is verdwenen uit `Managed devices`.
---
id: servicedesk-outlook-regels-spamfilter-veilige-afzenders
title: Outlook-regels, spamfilter en veilige afzenders controleren en herstellen
category: servicedesk
subcategory: E-mail en Microsoft 365
description: Diagnose en herstel van verdwenen e-mails door defecte of verdachte postvakregels, ongewenste e-mailinstellingen en veilige afzenders.
kind: troubleshooting
platform: Windows / Microsoft 365
difficulty: beginner
tech: [Microsoft Outlook, Exchange Online, Microsoft 365, PowerShell]
tags: [outlook, regels, inbox rules, spamfilter, ongewenste e-mail, veilige afzenders, safe senders, exchange online, phishing, bec, e-mail, troubleshooting]
wp: [B1-K2-W1, B1-K2-W2, B1-K3-W1]
related: [email-outlook-problemen-diagnosepad, servicedesk-macos-outlook-teams-cache-herstellen, servicedesk-onedrive-versiegeschiedenis-ransomware-herstel, topdesk-meldingen-registreren-eerste-tweedelijn]
status: practice
errorcodes: []
source: Microsoft Learn - Postvakregels en ongewenste e-mail beheren | https://learn.microsoft.com/en-us/exchange/security-and-compliance/mail-flow-rules/mail-flow-rules | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit diagnosepad wanneer een gebruiker meldt dat legitieme e-mails direct verdwijnen, standaard in `Ongewenste e-mail` belanden of ongevraagd naar een andere map worden verplaatst. Controleer hierbij ook direct op signalen van een gehackt account (Business Email Compromise).

## Veelvoorkomende oorzaken en herstelactie

| Symptoom | Waarschijnlijke oorzaak | Controle en herstel |
| :--- | :--- | :--- |
| Berichten van één leverancier belanden in Spam | Domein of afzender staat in `Geblokkeerde afzenders` | Verwijder uit geblokkeerde lijst en voeg toe aan `Veilige afzenders` |
| Alle inkomende mail verdwijnt naar `RSS-feeds` of `Verwijderde items` | Verdachte postvakregel (mogelijk accountcompromise) | Inspecteer `Get-InboxRule`, escaleer direct naar security en reset sessies |
| Mail komt wel op webmail aan, niet in desktop-Outlook | Client-only regel of beschadigde OST-synchronisatie | Controleer regels in Outlook Web (`OWA`) en vergelijk met desktop |
| Externe facturen worden automatisch doorgestuurd | Onbevoegde `ForwardingSmtpAddress` op postvak | Controleer `Get-Mailbox` doorstuurinstellingen en blokkeer extern doorsturen |

> [!VERIFIEER] Voeg nooit hele gratis webmaildomeinen (zoals `gmail.com` of `outlook.com`) toe aan `Veilige afzenders`. Daarmee omzeilt de gebruiker de spamfiltering voor alle afzenders van dat domein, wat het risico op phishing sterk verhoogt.

## Controle via Exchange Online PowerShell

1. Inspecteer de actieve postvakregels, doorstuuradressen en ongewenste e-mailconfiguratie zonder direct iets te wijzigen.

```powershell safe
# Verbind met Exchange Online en controleer regels en spaminstellingen
Connect-ExchangeOnline -UserPrincipalName beheerder@contoso.local

Get-InboxRule -Mailbox "s.jansen@contoso.local" |
  Select-Object Name, Enabled, Priority, MoveToFolder, ForwardTo, DeleteMessage

Get-Mailbox -Identity "s.jansen@contoso.local" |
  Select-Object UserPrincipalName, ForwardingAddress, ForwardingSmtpAddress, DeliverToMailboxAndForward

Get-MailboxJunkEmailConfiguration -Identity "s.jansen@contoso.local" |
  Select-Object Enabled, TrustedSendersAndDomains, BlockedSendersAndDomains
```

2. Herstel een onjuiste blokkering of verwijder een foutieve regel pas nadat de gebruiker (of security bij verdachte regels) dit bevestigt.

```powershell change admin
# Verwijder een afzender van de geblokkeerde lijst en zet deze op Veilige afzenders
Set-MailboxJunkEmailConfiguration -Identity "s.jansen@contoso.local" `
  -BlockedSendersAndDomains @{Remove="facturen@leverancier-voorbeeld.nl"} `
  -TrustedSendersAndDomains @{Add="facturen@leverancier-voorbeeld.nl"}

# Schakel een foutieve regel uit (vervang de exacte regelnaam)
Disable-InboxRule -Mailbox "s.jansen@contoso.local" -Identity "Verplaats-alles-oud" -Confirm:$false
```

3. In de nieuwe Outlook en Outlook Web (`OWA`) controleert de gebruiker dezelfde instellingen via `Instellingen` (tandwiel) -> `E-mail` -> `Regels` en `Ongewenste e-mail`.

## Voorbeeld

Medewerker `s.jansen@contoso.local` mist sinds gisteren alle e-mails met het woord `factuur`. De servicedesk draait een inspectie in Exchange Online PowerShell:

```text output
Name                 Enabled Priority MoveToFolder   ForwardTo DeleteMessage
----                 ------- -------- ------------   --------- -------------
Nieuwsbrieven        True    1        Nieuwsbrieven            False
.                    True    2        RSS-feeds                False

UserPrincipalName       ForwardingAddress ForwardingSmtpAddress DeliverToMailboxAndForward
-----------------       ----------------- --------------------- --------------------------
s.jansen@contoso.local                    smtp:ext@drop.example True
```

De regel met naam `.` en het onbekende externe doorstuuradres wijzen op accountovername. De servicedesk verwijdert de regel pas na vastlegging voor bewijs, blokkeert het doorstuuradres, reset direct wachtwoord en MFA-sessies en escaleert als P1-beveiligingsincident naar de tweedelijn/security.

## Veelvoorkomende fouten

- Een verdachte regel stilzwijgend verwijderen zonder eerst een schermafbeelding of PowerShell-export op te slaan en zonder het account te controleren op overname.
- Alleen de desktop-Outlook van de gebruiker controleren terwijl een regel op serverniveau (via `OWA` of Exchange) actief blijft op alle apparaten.
- Vergeten dat tenantbrede antispamregels in Microsoft Defender for Office 365 (quarantaine) boven de persoonlijke lijst `Veilige afzenders` kunnen gaan bij malafide bijlagen of falende DMARC/SPF.
- Een regel niet stoppen met `Stop processing more rules`, waardoor twee regels elkaar tegenwerken en e-mails in onverwachte mappen eindigen.

## Controle achteraf

Controleer opnieuw met `Get-InboxRule` en `Get-MailboxJunkEmailConfiguration` of de instellingen schoon zijn, en laat een testbericht sturen om te bevestigen dat dit normaal in `Postvak IN` aankomt.

```powershell safe
Get-InboxRule -Mailbox "s.jansen@contoso.local" | Format-Table Name, Enabled, MoveToFolder
Get-Mailbox -Identity "s.jansen@contoso.local" | Format-Table UserPrincipalName, ForwardingSmtpAddress
```
---
id: servicedesk-onedrive-versiegeschiedenis-ransomware-herstel
title: Bestanden herstellen met OneDrive-versiegeschiedenis en ransomware-herstel
category: servicedesk
subcategory: Cloudopslag en Herstel
description: Stappenplan om overschreven, verwijderde of door ransomware versleutelde bestanden te herstellen via OneDrive voor Bedrijven.
kind: procedure
platform: Microsoft 365 / Windows
difficulty: gemiddeld
tech: [OneDrive for Business, SharePoint Online, Microsoft 365, Microsoft Defender]
tags: [onedrive, versiegeschiedenis, version history, ransomware, herstel, restore, prullenbak, recycle bin, microsoft 365, incident, backup, sharepoint]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [itil-incident-probleem-wijziging, servicedesk-outlook-regels-spamfilter-veilige-afzenders, topdesk-meldingen-registreren-eerste-tweedelijn, oplossing-documenteren-escaleren]
status: practice
errorcodes: []
source: Microsoft Support - Uw OneDrive herstellen | https://support.microsoft.com/nl-nl/office/uw-onedrive-herstellen-fa231298-759d-41cf-bcd0-25ac53eb8a15 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure wanneer een gebruiker één belangrijk bestand per ongeluk heeft overschreven of verwijderd, of wanneer honderden bestanden plotseling zijn versleuteld door ransomware en je de volledige OneDrive moet terugzetten naar een veilig tijdstip.

## Herstelopties in OneDrive voor Bedrijven

| Situatie | Te gebruiken functie | Maximale terugkijkperiode | Aandachtspunt |
| :--- | :--- | :--- | :--- |
| Eén bestand verkeerd opgeslagen | `Versiegeschiedenis` | Afhankelijk van tenantbeleid (vaak 500 versies) | Beste keuze; andere bestanden blijven ongewijzigd |
| Bestand of map verwijderd | `Prullenbak` + `Prullenbak in tweede fase` | Standaard 93 dagen (totaal) | Beheerder of gebruiker kan items selectief terugzetten |
| Massale verwijdering of ransomware | `Uw OneDrive herstellen` (`Restore your OneDrive`) | Maximaal 30 dagen terug | Isoleer eerst het besmette apparaat vóór herstel |
| Herstel nodig voorbij 30/93 dagen | Externe Microsoft 365-back-up (tweedelijn) | Conform retentiebeleid | Escaleer naar systeembeheer met exact tijdstip |

> [!VERIFIEER] De bewaartermijn van versies en prullenbakken kan per organisatie afwijken door bewaarbeleid (Retention Policies) of Microsoft Purview-instellingen. Herstel bij ransomware nooit voordat de besmette werkplek van het netwerk is losgekoppeld.

## Stappenplan bij enkel bestand vs. ransomware

1. **Alleen bij vermoeden van ransomware (verplichte eerste stap):**
   - Koppel de werkplek direct los van netwerk en Wi-Fi (of laat de tweedelijn het apparaat isoleren in Microsoft Defender for Endpoint).
   - Pauzeer of ontkoppel de lokale OneDrive-syncclient, anders versleutelt de actieve malware de zojuist herstelde bestanden direct opnieuw.
   - Registreer het incident als hoge prioriteit en escaleer direct naar security/tweedelijn.

```powershell safe
# Controleer op een Windows-werkplek of het OneDrive-proces actief is en bekijk recente gewijzigde bestanden
Get-Process -Name OneDrive -ErrorAction SilentlyContinue | Select-Object Name, Id, StartTime
Get-ChildItem -Path "$env:OneDriveCommercial" -Recurse -File -ErrorAction SilentlyContinue |
  Sort-Object LastWriteTime -Descending | Select-Object -First 10 FullName, Length, LastWriteTime
```

2. **Enkel bestand herstellen via Versiegeschiedenis (OneDrive Web):**
   - Open OneDrive in de browser via `https://contoso-my.sharepoint.com` (op een schone werkplek).
   - Klik op de drie puntjes naast het bestand -> kies `Versiegeschiedenis`.
   - Selecteer de laatste gezonde versie vóór de fout -> klik op de drie puntjes naast die versie -> kies `Herstellen` (of `Downloaden` om versies eerst te vergelijken).

3. **Volledige OneDrive terugzetten (massale schade of ransomware):**
   - Klik in OneDrive Web rechtsboven op `Instellingen` (tandwiel) -> `Uw OneDrive herstellen`.
   - Kies een datum uit de keuzelijst (bijv. `Gisteren`) of `Aangepaste datum en tijd`.
   - Gebruik het activiteitsoverzicht met de schuifbalk om exact de eerste verdachte wijziging (zoals massale naamswijzigingen naar `.locked`) te selecteren.
   - Klik op `Herstellen` en wacht tot OneDrive alle terugdraai-acties heeft voltooid.

```text safe
Sjabloon TOPdesk-escalatie bij ransomware-herstel:
- Gebruiker: p.vermeer@contoso.local
- Werkplek: WKS-104 (10.20.10.104) - netwerkkabel verwijderd om 10:12
- Eerste verdachte bestandsactie in OneDrive: 2026-12-02 10:04 (extensie .enc)
- Status herstel: OneDrive webherstel gepland na bevestiging isolatie door security
```

## Voorbeeld

Op werkplek `WKS-104` van gebruiker `p.vermeer@contoso.local` worden binnen twee minuten 420 bestanden hernoemd naar `.enc`. Na netwerkisolatie controleert de medewerker op een schone beheerwerkplek het activiteitenlogboek in OneDrive Web:

```text output
OneDrive Hersteloverzicht - p.vermeer@contoso.local
---------------------------------------------------
2026-12-02 10:06  420 bestanden hernoemd (*.enc)   [Geselecteerd om terug te draaien]
2026-12-02 10:04  README_DECRYPT.txt aangemaakt    [Geselecteerd om terug te draaien]
2026-12-02 09:48  Kwartaalcijfers_Q4.xlsx bewerkt  [Laatste veilige punt]

Resultaat: 420 bestanden hersteld naar staat van 2026-12-02 09:50.
```

## Veelvoorkomende fouten

- Direct `Uw OneDrive herstellen` starten terwijl de besmette laptop nog online is en OneDrive actief synchroniseert, waardoor herstelde bestanden meteen weer versleuteld worden.
- De volledige OneDrive terugzetten voor slechts één overschreven Excel-bestand, waardoor ook alle legitieme wijzigingen van collega's of de gebruiker zelf na dat tijdstip worden teruggedraaid.
- Vergeten de `Prullenbak in tweede fase` te controleren wanneer een gebruiker de gewone prullenbak zelf al heeft geleegd.
- Aannemen dat `Uw OneDrive herstellen` ook automatisch alle gedeelde SharePoint-documentbibliotheken van de afdeling terugzet; die moeten apart op bibliotheekniveau worden hersteld.

## Controle achteraf

Open drie willekeurige herstelde Office-bestanden in de webversie van Word of Excel op een schone werkplek om te controleren of de inhoud leesbaar is en de bestandsnamen geen versleutelingsextensie meer hebben. Controleer daarnaast of de werkplek pas opnieuw met OneDrive synchroniseert nadat deze volledig is herïnstalleerd of door security is vrijgegeven.
