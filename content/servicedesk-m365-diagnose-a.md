---
id: servicedesk-teams-chat-berichten-synchroniseren-niet
title: Microsoft Teams chatberichten synchroniseren niet oplossen
category: servicedesk
subcategory: Microsoft 365 & Teams
description: Diagnosepad voor het verhelpen van vertraagde, ontbrekende of vastlopende chatberichten in de Microsoft Teams desktopclient.
kind: troubleshooting
platform: Windows 11 / Microsoft 365
difficulty: beginner
tech: [Microsoft Teams, Microsoft 365, Windows 11, PowerShell]
tags: [teams, chat, berichten, synchronisatie, cache, teams-cache, webclient, netwerk, m365, servicedesk, storing, sync]
wp: [B1-K2-W1, B1-K2-W2]
related: [servicedesk-teams-gasttoegang-externe-vergadering-geblokkeerd, geen-internet-diagnosepad, dns-werkt-niet-diagnosepad, email-outlook-problemen-diagnosepad]
status: practice
errorcodes: []
source: Microsoft Learn Teams Cache | https://learn.microsoft.com/microsoftteams/troubleshoot/teams-administration/clear-teams-cache | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit diagnosepad wanneer een gebruiker meldt dat nieuwe chatberichten in Microsoft Teams niet binnenkomen, verzonden berichten op `Verzenden...` blijven hangen of een chatgesprek verouderde tekst toont op de werkplek. Door eerst de webclient te vergelijken met de desktopclient bepaal je binnen enkele minuten of de oorzaak lokaal op het werkstation ligt of in de tenant/netwerkverbinding.

## Diagnosepad en oorzaken

| Symptoom | Waarschijnlijke oorzaak | Eerste controle |
| :--- | :--- | :--- |
| Berichten wel zichtbaar in webclient, niet in desktopclient | Corrupte lokale Teams-cache of verouderde sessietoken | Test op `https://teams.microsoft.com` en wis lokale cache |
| Berichten blijven op verzenden staan in zowel web als desktop | Netwerkblokkade, VPN/proxy-timeout of M365-storing | Controleer Microsoft 365 Service Health en TLS-verbinding |
| Alleen een specifiek kanaal of groepschat ververst niet | Verlopen authenticatietoken of tijdelijke client-desync | Meld Teams volledig af en opnieuw aan met MFA |
| Berichten verschijnen pas na herstart van Windows | Achtergrondproces `ms-teams.exe` vastgelopen | Sluit alle Teams-processen via Taakbeheer of PowerShell |

## Stap-voor-stap oplossen

1. **Isoleer client versus cloud**: laat de gebruiker inloggen op `https://teams.microsoft.com` in een InPrivate-venster. Zijn alle recente chatberichten daar wel actueel, dan zit de storing lokaal in de desktopclient.
2. **Controleer netwerkverbinding met Teams-endpoints**: verifieer vanaf het werkstation of poort 443 naar Microsoft Teams bereikbaar is.

```powershell safe
Test-NetConnection -ComputerName teams.microsoft.com -Port 443
Test-NetConnection -ComputerName login.microsoftonline.com -Port 443
```

3. **Sluit Teams volledig af en wis de lokale cache**: voor de nieuwe Microsoft Teams-client (MSIX) staan de cachebestanden onder `Packages`. Sluit eerst het proces en verwijder daarna de cachemap.

```powershell change
Get-Process -Name "ms-teams" -ErrorAction SilentlyContinue | Stop-Process -Force
$cachePad = Join-Path $env:LOCALAPPDATA "Packages\MSTeams_8wekyb3d8bbwe\LocalCache\Microsoft\MSTeams"
if (Test-Path $cachePad) {
    Remove-Item -Path "$cachePad\*" -Recurse -Force
    Write-Output "Teams-cache succesvol gewist: $cachePad"
}
```

4. **Start Teams opnieuw en meld aan**: laat de gebruiker Teams openen via het Startmenu. Teams bouwt de lokale cache direct opnieuw op en synchroniseert de recente chatgeschiedenis vanaf Microsoft 365.

> [!VERIFIEER] Op oudere werkstations met Classic Teams staat de cache in `%APPDATA%\Microsoft\Teams` in plaats van het MSIX-pad onder `%LOCALAPPDATA%\Packages\MSTeams_8wekyb3d8bbwe`. Controleer bij beheerde Windows-omgevingen ook of AppLocker of een proxy TLS-inspectie uitvoert op `*.teams.microsoft.com`.

## Voorbeeld

Diagnose en cache-reset uitgevoerd op werkstation `WKS-042` (`10.20.10.5`) in domein `contoso.local` na melding van niet-synchroniserende 1-op-1 chats.

```text output
PS C:\Users\j.bakker> Test-NetConnection -ComputerName teams.microsoft.com -Port 443

ComputerName     : teams.microsoft.com
RemoteAddress    : 52.113.194.132
RemotePort       : 443
InterfaceAlias   : Ethernet0
SourceAddress    : 10.20.10.5
TcpTestSucceeded : True

PS C:\Users\j.bakker> Get-Process -Name "ms-teams" -ErrorAction SilentlyContinue | Stop-Process -Force
PS C:\Users\j.bakker> Remove-Item -Path "$env:LOCALAPPDATA\Packages\MSTeams_8wekyb3d8bbwe\LocalCache\Microsoft\MSTeams\*" -Recurse -Force
Teams-cache succesvol gewist: C:\Users\j.bakker\AppData\Local\Packages\MSTeams_8wekyb3d8bbwe\LocalCache\Microsoft\MSTeams
```

## Veelvoorkomende fouten

- Alleen op het kruisje van het Teams-venster klikken: Teams blijft actief in het systeemvak waardoor vergrendelde cachebestanden niet verwijderd kunnen worden.
- Vergeten eerst de webclient te testen: bij een actieve Microsoft 365-storing of firewallblokkade lost een lokale cache-reset niets op.
- De volledige map `MSTeams_8wekyb3d8bbwe` verwijderen in plaats van alleen `LocalCache\Microsoft\MSTeams`: hiermee kunnen app-instellingen of registraties beschadigen.
- Datum en tijd op het werkstation niet controleren: een tijdsverschil van meer dan 5 minuten veroorzaakt fouten bij het vernieuwen van OAuth-tokens.

## Controle achteraf

Laat de gebruiker na het opnieuw opstarten van Teams een testbericht sturen naar een collega of servicedeskaccount en controleer of het vinkje voor aflevering direct verschijnt. Verifieer daarnaast of een inkomend antwoord binnen enkele seconden zichtbaar wordt op zowel de desktopclient als de webclient, en noteer de uitgevoerde cache-reset in de melding.
---
id: servicedesk-teams-gasttoegang-externe-vergadering-geblokkeerd
title: Teams gasttoegang en externe vergadering geblokkeerd diagnosticeren
category: servicedesk
subcategory: Microsoft 365 & Teams
description: Diagnosepad voor het achterhalen waarom gebruikers of gasten niet kunnen deelnemen aan een externe Microsoft Teams-vergadering of gastomgeving.
kind: troubleshooting
platform: Microsoft 365 / Teams Admin Center
difficulty: gemiddeld
tech: [Microsoft Teams, Microsoft Entra ID, Microsoft 365, PowerShell]
tags: [teams, gasttoegang, guest-access, external-access, federatie, vergadering, entra-id, b2b, beleid, m365, servicedesk, geblokkeerd]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [servicedesk-teams-chat-berichten-synchroniseren-niet, aanmelden-domeinverbinding-diagnosepad, topdesk-meldingen-registreren-eerste-tweedelijn, oplossing-documenteren-escaleren]
status: practice
errorcodes: []
source: Microsoft Learn Teams External Access | https://learn.microsoft.com/microsoftteams/trusted-organizations-external-meetings-chat | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit artikel wanneer een interne medewerker niet kan deelnemen aan een Teams-vergadering van een externe organisatie, of wanneer een externe gast een foutmelding krijgt zoals `Uw organisatie staat geen deelname toe` of `Geen toegang tot deze tenant`. Dit diagnosepad helpt om snel onderscheid te maken tussen Teams-vergaderbeleid, domeinfederatie en Entra ID B2B-instellingen.

## Verschil tussen toegangsvormen in Teams

| Toegangsvorm | Gebruiksscenario | Waar ingesteld | Typische blokkade |
| :--- | :--- | :--- | :--- |
| Externe toegang (federatie) | 1-op-1 chatten en bellen met ander M365-domein | Teams Admin Center > External access | Domein staat niet op toegestane lijst |
| Gasttoegang (B2B) | Externe gebruiker toevoegen aan een Team of kanaal | Teams Admin Center + Microsoft Entra ID | Gastuitnodigingen of domein geblokkeerd in Entra ID |
| Anonieme vergaderdeelname | Externen deelnemen via browser zonder Teams-account | Teams Admin Center > Meeting settings | Anonieme deelname staat uitgeschakeld |
| Cross-Tenant Access | Medewerker logt in als gast bij partner-tenant | Entra ID > External Identities | Outbound B2B-toegang beperkt door securitybeleid |

## Beleid en domeinbeperkingen controleren

1. **Verzamel exacte gegevens van de gebruiker**: noteer de exacte foutmelding, het e-mailadres en domein van de externe partij, of de gebruiker via desktop of browser (InPrivate) deelneemt, en of het om een vergadering of een Team-kanaal gaat.
2. **Controleer de Teams-federatie en vergaderinstellingen**: verbind als Teams-beheerder (alleen-lezen controle) met de MicrosoftTeams PowerShell-module.

```powershell safe
Connect-MicrosoftTeams
Get-CsTenantFederationConfiguration | Select-Object AllowFederatedUsers, AllowedDomains, BlockedDomains
Get-CsTeamsMeetingPolicy -Identity Global | Select-Object AllowAnonymousUsersToJoinMeeting, AutoAdmittedUsers
Get-CsTeamsClientConfiguration | Select-Object AllowGuestUser
```

3. **Controleer of het probleem bij de eigen tenant of de partner ligt**: laat de gebruiker de vergaderlink openen in een InPrivate-browservenster zonder in te loggen. Lukt anonieme deelname wel, dan blokkeert waarschijnlijk een uitgaande federatie- of Cross-Tenant-regel het eigen werkaccount.
4. **Escaleer gericht naar tweedelijns/cloudbeheer**: wijzig nooit zelfstandig tenant-brede toegestane domeinen zonder goedgekeurd wijzigingsverzoek. Leg in de escalatie vast welk extern domein geblokkeerd wordt en welke instelling (`AllowedDomains`, `AllowAnonymousUsersToJoinMeeting` of Entra ID `Cross-Tenant Access`) afwijkt.

> [!VERIFIEER] Voor het uitlezen van Teams-beleid via PowerShell zijn minimaal de rol Teams Administrator of een leesrol in Microsoft 365 en de module `MicrosoftTeams` vereist. De exacte parameter- en portalnamen in Entra ID External Identities kunnen per tenant-update licht wijzigen.

## Voorbeeld

Controle vanaf beheerserver `SRV-ADM01` (`10.20.10.5`) voor een medewerker van `contoso.nl` die niet kon deelnemen aan een Teams-vergadering met `partner.contoso.local`.

```text output
PS C:\Scripts> Get-CsTenantFederationConfiguration | Select-Object AllowFederatedUsers, AllowedDomains, BlockedDomains

AllowFederatedUsers : True
AllowedDomains      : AllowedDomains=[leverancier-a.nl; klant-b.nl]
BlockedDomains      :

PS C:\Scripts> Get-CsTeamsMeetingPolicy -Identity Global | Select-Object AllowAnonymousUsersToJoinMeeting, AutoAdmittedUsers

AllowAnonymousUsersToJoinMeeting : False
AutoAdmittedUsers                : EveryoneInCompanyExcludingGuests

PS C:\Scripts> Get-CsTeamsClientConfiguration | Select-Object AllowGuestUser

AllowGuestUser : True
```

Uit de uitvoer blijkt dat `AllowedDomains` als allowlist werkt en `partner.contoso.local` nog niet is toegestaan. Daarnaast staat `AllowAnonymousUsersToJoinMeeting` op `False`.

## Veelvoorkomende fouten

- Gasttoegang en externe toegang door elkaar halen: een vergaderlink van een ander bedrijf valt onder externe toegang of anonieme deelname, niet automatisch onder B2B-gasttoegang.
- Vergeten dat Entra ID Conditional Access MFA of een compliant apparaat kan vereisen voor gastaccounts, waardoor de gebruiker na het inloggen wordt tegengehouden.
- Een domein direct openzetten zonder RFC of goedkeuring van security: het aanpassen van federatielijsten is een beveiligingswijziging.
- Niet controleren met welk account de browser is aangemeld: een oud persoonlijk Microsoft-account in de browser veroorzaakt vaak verwarrende toegangsweigeringen.

## Controle achteraf

Na goedkeuring en verwerking van de beleidsaanpassing (houd rekening met 15 tot 60 minuten replicatietijd in Microsoft 365) laat je de gebruiker opnieuw op de vergaderlink klikken of de gastuitnodiging accepteren. Controleer of de lobby normaal opent zonder foutmelding en leg de domeinnaam en het ticketnummer vast in de documentatie.
---
id: servicedesk-outlook-zoekindex-herbouwen-diagnosepad
title: Outlook zoekfunctie en Windows zoekindex herbouwen
category: servicedesk
subcategory: Microsoft 365 & Outlook
description: Stappenplan voor het diagnosticeren en herstellen van een defecte of onvolledige zoekfunctie in Classic Outlook via Windows Search.
kind: troubleshooting
platform: Windows 10/11 / Microsoft 365
difficulty: beginner
tech: [Microsoft Outlook, Windows Search, Windows 11, PowerShell]
tags: [outlook, zoeken, zoekindex, windows-search, wsearch, ost, cached-mode, indexeren, m365, servicedesk, troubleshooting, search]
wp: [B1-K2-W1, B1-K2-W2]
related: [email-outlook-problemen-diagnosepad, servicedesk-outlook-gedeelde-agenda-synchronisatie-probleem, servicedesk-outlook-mailbox-archief-bijna-vol-oplossen, oplossing-documenteren-escaleren]
status: practice
errorcodes: []
source: Microsoft Learn Outlook Search Troubleshooting | https://learn.microsoft.com/outlook/troubleshoot/search/no-search-results-returned-for-pop-imap-or-exchange-accounts | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit diagnosepad wanneer zoeken in Classic Outlook geen resultaten teruggeeft, alleen heel oude e-mails vindt of de melding toont `Zoekresultaten zijn mogelijk onvolledig omdat items nog worden geïndexeerd`. Met deze stappen bepaal je of het probleem in Exchange Online, de Outlook-indexlocaties of de Windows Search-service (`WSearch`) zit.

## Diagnosepad voor zoekproblemen

| Symptoom | Waarschijnlijke oorzaak | Actie |
| :--- | :--- | :--- |
| Zoeken werkt in OWA (`outlook.office.com`), maar niet in Outlook desktop | Lokale Windows-zoekindex corrupt of gestopt | Controleer `WSearch` en herbouw de zoekindex |
| Alleen e-mails van het laatste jaar zijn vindbaar | Cached Exchange Mode schuifregelaar staat op 1 jaar | Controleer zoekbereik (`Huidige postvak`) of cache-periode |
| Indexeringsstatus blijft op duizenden resterende items hangen | Beschadigd `.ost`-bestand of vastgelopen `WSearch`-service | Herstart `WSearch` of maak een nieuw Outlook-profiel/OST |
| Microsoft Outlook ontbreekt bij Geïndexeerde locaties | Outlook uitgevinkt in Indexeringsopties of GPO-beleid | Schakel Microsoft Outlook weer in en controleer registerbeleid |

## Windows Search controleren en index herbouwen

1. **Test via Outlook on the Web (OWA)**: laat de gebruiker dezelfde zoekterm invoeren op `https://outlook.office.com`. Werkt zoeken daar wel direct, dan is de serverindex gezond en ligt de oorzaak lokaal op Windows.
2. **Controleer de indexeringsstatus in Outlook**: klik in Classic Outlook op de zoekbalk, open `Zoekhulpmiddelen` > `Indexeringsstatus` en bekijk hoeveel items nog verwerkt moeten worden.
3. **Controleer de `WSearch`-service en registerblokkades**: voer onderstaande controles uit op het werkstation.

```powershell safe
Get-Service -Name WSearch | Select-Object Name, Status, StartType
Get-ItemProperty -Path "HKLM:\SOFTWARE\Policies\Microsoft\Windows\Windows Search" -ErrorAction SilentlyContinue |
    Select-Object PreventIndexingOutlook
Get-ChildItem -Path "$env:LOCALAPPDATA\Microsoft\Outlook" -Filter "*.ost" -ErrorAction SilentlyContinue |
    Select-Object Name, @{Name="SizeGB";Expression={[math]::Round($_.Length/1GB,2)}}, LastWriteTime
```

4. **Herstart Windows Search en start index-herbouw**: open met beheerrechten `Indexeringsopties` (`control srchadmin.dll`), controleer of `Microsoft Outlook` is aangevinkt onder `Wijzigen`, en klik onder `Geavanceerd` op `Opnieuw samenstellen` (Rebuild). Herstart indien nodig eerst de service.

```powershell change admin
Restart-Service -Name WSearch -Force
Start-Process -FilePath "control.exe" -ArgumentList "srchadmin.dll"
```

> [!VERIFIEER] Dit diagnosepad geldt voor Classic Outlook voor Windows, dat gebruikmaakt van Windows Search en een lokaal `.ost`-bestand. De nieuwe Outlook voor Windows (`olk.exe`) gebruikt cloudgebaseerde Microsoft Search en vertrouwt niet op de lokale `WSearch`-index.

## Voorbeeld

Controle op werkstation `WKS-108` (`10.20.10.5`) in domein `contoso.local` waar zoeken in Outlook geen recente facturen opleverde.

```text output
PS C:\Windows\System32> Get-Service -Name WSearch | Select-Object Name, Status, StartType

Name    Status  StartType
----    ------  ---------
WSearch Stopped Manual

PS C:\Windows\System32> Get-ChildItem -Path "$env:LOCALAPPDATA\Microsoft\Outlook" -Filter "*.ost" | Select-Object Name, @{Name="SizeGB";Expression={[math]::Round($_.Length/1GB,2)}}, LastWriteTime

Name                     SizeGB LastWriteTime
----                     ------ -------------
m.devries@contoso.nl.ost  14.82 02-12-2026 09:41:12

PS C:\Windows\System32> Set-Service -Name WSearch -StartupType Automatic
PS C:\Windows\System32> Start-Service -Name WSearch
```

Na het terugzetten van `WSearch` op `Automatic` en het starten van `Opnieuw samenstellen` begon de index direct met het opnieuw opbouwen van de mailboxitems.

## Veelvoorkomende fouten

- De gebruiker laten denken dat de index binnen een minuut klaar is: bij een `.ost`-bestand van 15 GB of groter kan opnieuw indexeren enkele uren duren, vooral terwijl Outlook openstaat.
- Vergeten te controleren of `WSearch` via een Group Policy of beveiligingsprofiel bewust is uitgeschakeld (bijvoorbeeld op bepaalde RDS/VDI-servers).
- Direct een volledig nieuw Windows-profiel aanmaken terwijl het probleem eenvoudig op te lossen was via `Indexeringsopties` of het opnieuw opbouwen van het `.ost`-bestand.
- Zoeken in een gedeelde mailbox terwijl Cached Exchange Mode voor gedeelde mappen problemen geeft met lokale indexering.

## Controle achteraf

Controleer na het herbouwen in Classic Outlook via `Zoekhulpmiddelen` > `Indexeringsstatus` of het aantal resterende items is gedaald naar `0`. Voer daarna twee testzoekopdrachten uit (een recente e-mail van vandaag en een oudere e-mail van enkele maanden geleden) en vergelijk de resultaten met OWA.
---
id: servicedesk-outlook-gedeelde-agenda-synchronisatie-probleem
title: Gedeelde agenda synchroniseert niet in Outlook oplossen
category: servicedesk
subcategory: Microsoft 365 & Outlook
description: Diagnosepad voor het oplossen van niet-bijgewerkte, ontbrekende of foutief gesynchroniseerde gedeelde agenda's in Microsoft Outlook en Exchange Online.
kind: troubleshooting
platform: Windows 10/11 / Exchange Online
difficulty: gemiddeld
tech: [Microsoft Outlook, Exchange Online, Microsoft 365, PowerShell]
tags: [outlook, gedeelde-agenda, shared-calendar, synchronisatie, machtigingen, cached-mode, rest-sync, exchange-online, agenda, m365, servicedesk]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [email-outlook-problemen-diagnosepad, servicedesk-outlook-zoekindex-herbouwen-diagnosepad, servicedesk-outlook-mailbox-archief-bijna-vol-oplossen, topdesk-meldingen-registreren-eerste-tweedelijn]
status: practice
errorcodes: []
source: Microsoft Learn Shared Calendar Sync | https://learn.microsoft.com/outlook/troubleshoot/calendaring/how-to-enable-and-disable-the-outlook-calendar-sharing-updates | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit diagnosepad wanneer afspraken in een gedeelde agenda van een collega of vergaderruimte niet zichtbaar zijn in Outlook, wijzigingen niet worden opgeslagen of de gebruiker foutmeldingen krijgt bij het openen van de agenda. Hiermee onderscheid je snel tussen ontbrekende Exchange-machtigingen en verouderde lokale MAPI-synchronisatie.

## Oorzaken en oplossingsrichtingen

| Oorzaak | Kenmerk | Oplossingsrichting |
| :--- | :--- | :--- |
| Onvoldoende agendarechten | Gebruiker ziet alleen `Bezet` of krijgt toegang geweigerd in OWA en desktop | Controleer en corrigeer mapmachtigingen in Exchange Online |
| Oude MAPI-agendasync actief | Afspraak wel zichtbaar in OWA, maar niet of vertraagd in Classic Outlook | Schakel `Verbeteringen voor gedeelde agenda's` (REST) in |
| Verouderde cache van gedeelde agenda | Agenda blijft vastzitten op oude afspraken na rechtenwijziging | Verwijder de gedeelde agenda uit Outlook en voeg deze opnieuw toe |
| Gemengde delegatierechten | Assistent kan afspraken lezen maar niet verplaatsen of bewerken | Controleer verschil tussen `Reviewer`, `Editor` en `Delegate` |

## Rechten en synchronisatie controleren

1. **Vergelijk met Outlook on the Web (OWA)**: laat de gebruiker de gedeelde agenda openen op `https://outlook.office.com`. Als de afspraken daar ook ontbreken of niet bewerkbaar zijn, controleer dan eerst de Exchange-machtigingen.
2. **Controleer agendarechten via Exchange Online PowerShell**: lees de huidige machtigingen uit van de eigenaar van de agenda.

```powershell safe
Connect-ExchangeOnline
Get-MailboxFolderPermission -Identity "directie@contoso.nl:\Agenda" |
    Select-Object User, AccessRights, SharingPermissionFlags
```

3. **Corrigeer ontbrekende machtigingen (alleen na akkoord eigenaar)**: pas het rechtenniveau aan, bijvoorbeeld naar `Editor` voor iemand die afspraken mag aanmaken en wijzigen.

```powershell change
Set-MailboxFolderPermission -Identity "directie@contoso.nl:\Agenda" `
    -User "s.visser@contoso.nl" `
    -AccessRights Editor
```

4. **Schakel REST-synchronisatie in bij Classic Outlook**: ga op het werkstation naar `Bestand` > `Accountinstellingen` > `Accountinstellingen` > selecteer het Exchange-account > `Wijzigen` > `Meer instellingen` > tabblad `Geavanceerd`. Zet het vinkje aan bij `Verbeteringen voor gedeelde agenda's inschakelen`, herstart Outlook, verwijder de gedeelde agenda uit de agendalijst en voeg deze opnieuw toe.

> [!VERIFIEER] De mapnaam van de agenda in Exchange Online is taalafhankelijk: bij Nederlandstalige postvakken is dit meestal `:\Agenda`, bij Engelstalige postvakken `:\Calendar`. Controleer bij foutmeldingen de exacte mapnaam via `Get-MailboxFolderStatistics -Identity directie@contoso.nl -FolderScope Calendar`.

## Voorbeeld

Controle uitgevoerd vanaf beheerserver `SRV-ADM01` (`10.20.10.5`) voor secretaresse `s.visser@contoso.nl` op werkstation `WKS-042` die afspraken van `directie@contoso.nl` niet kon bewerken.

```text output
PS C:\Scripts> Get-MailboxFolderPermission -Identity "directie@contoso.nl:\Agenda" | Select-Object User, AccessRights, SharingPermissionFlags

User                 AccessRights       SharingPermissionFlags
----                 ------------       ----------------------
Default              {AvailabilityOnly}
Anonymous            {None}
Sanne Visser         {Reviewer}         None

PS C:\Scripts> Set-MailboxFolderPermission -Identity "directie@contoso.nl:\Agenda" -User "s.visser@contoso.nl" -AccessRights Editor
PS C:\Scripts> Get-MailboxFolderPermission -Identity "directie@contoso.nl:\Agenda" -User "s.visser@contoso.nl" | Select-Object User, AccessRights

User         AccessRights
----         ------------
Sanne Visser {Editor}
```

## Veelvoorkomende fouten

- Machtigingen aanpassen zonder toestemming van de agenda-eigenaar of teamleider: dit is een privacy- en autorisatierisico.
- `FullAccess` op de hele mailbox geven terwijl alleen agendamentoegang (`Editor`) nodig is: hierdoor krijgt de gebruiker onbedoeld toegang tot alle e-mails.
- Na het wijzigen van rechten de oude agenda-koppeling in Classic Outlook laten staan zonder Outlook te herstarten of de agenda opnieuw te openen.
- `:\Calendar` invoeren bij een Nederlandstalige mailbox en denken dat het account niet bestaat, terwijl de map `:\Agenda` heet.

## Controle achteraf

Laat de gebruiker een testafspraak aanmaken of bewerken in de gedeelde agenda en controleer direct in OWA (of bij de eigenaar) of de wijziging binnen enkele seconden zichtbaar is. Verwijder daarna de testafspraak en registreer het toegekende rechtenniveau en de akkoordgever in het ticket.
---
id: servicedesk-outlook-mailbox-archief-bijna-vol-oplossen
title: Outlook mailbox of online archief bijna vol oplossen
category: servicedesk
subcategory: Microsoft 365 & Outlook
description: Diagnosepad voor het analyseren en verhelpen van volle Exchange Online mailboxen, Recoverable Items-mappen, lokale OST-limieten en online archieven.
kind: troubleshooting
platform: Exchange Online / Microsoft 365
difficulty: gemiddeld
tech: [Exchange Online, Microsoft Outlook, Microsoft 365, PowerShell]
tags: [outlook, mailbox, quotum, opslag, online-archief, archive, recoverable-items, ost, retentiebeleid, exchange-online, m365, servicedesk]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [email-outlook-problemen-diagnosepad, servicedesk-outlook-zoekindex-herbouwen-diagnosepad, servicedesk-outlook-gedeelde-agenda-synchronisatie-probleem, itil-incident-probleem-wijziging]
status: practice
errorcodes: []
source: Microsoft Learn Exchange Online Mailbox Storage | https://learn.microsoft.com/exchange/troubleshoot/user-and-shared-mailboxes/increase-or-customize-mailbox-size | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit diagnosepad wanneer een gebruiker de waarschuwing `Uw postvak is bijna vol` ontvangt, geen e-mails meer kan verzenden of ontvangen, of wanneer Outlook meldt dat het `.ost`-bestand de maximale grootte heeft bereikt. Hiermee stel je vast welke opslaglaag vol zit en welke veilige actie de mailbox weer bruikbaar maakt.

## Opslaglagen en typische limieten

| Opslagonderdeel | Typische limiet | Gevolg bij overschrijding | Eerste controle |
| :--- | :--- | :--- | :--- |
| Primair postvak (Exchange Online) | 50 GB (Plan 1) of 100 GB (Plan 2) | Geen verzending en later geen ontvangst van e-mail | `Get-MailboxStatistics` |
| Recoverable Items (Herstelbare items) | 30 GB (zonder hold) of 100 GB (met hold) | Gebruiker kan geen e-mails meer definitief verwijderen | `Get-MailboxFolderStatistics` |
| Online Archief (In-Place Archive) | 50 GB of 100 GB (tot 1,5 TB bij Auto-Expanding) | Archiefbeleid verplaatst geen oudere mail meer | `Get-MailboxStatistics -Archive` |
| Lokaal Outlook `.ost`-bestand | Standaard 50 GB in Windows | Outlook kan lokaal geen nieuwe mail meer synchroniseren | Controleer `.ost`-grootte en cache-periode |

## Opslaggebruik uitlezen en archief activeren

1. **Lees de actuele quota en vulling uit**: controleer altijd zowel de primaire mailbox, de map `Recoverable Items` als een eventueel bestaand online archief.

```powershell safe
Connect-ExchangeOnline
$upn = "p.jansen@contoso.nl"
Get-Mailbox -Identity $upn |
    Select-Object UserPrincipalName, ProhibitSendQuota, ProhibitSendReceiveQuota, ArchiveStatus, LitigationHoldEnabled, RetentionPolicy
Get-MailboxStatistics -Identity $upn |
    Select-Object DisplayName, TotalItemSize, TotalDeletedItemSize, ItemCount
Get-MailboxFolderStatistics -Identity $upn -FolderScope RecoverableItems |
    Select-Object Name, ItemsInFolder, FolderAndSubfolderSize
```

2. **Bepaal de juiste maatregel op basis van de bevinding**:
   - **Primair postvak vol, archief uit**: activeer het online archief (mits de licentie dit ondersteunt) en start de Managed Folder Assistant zodat het retentiebeleid oudere e-mails verplaatst.
   - **Lokaal `.ost`-bestand rond 50 GB terwijl cloudmailbox nog ruimte heeft**: verklein in Outlook de Cached Exchange Mode-schuifregelaar (bijvoorbeeld van `Alle` naar `1 jaar`).
   - **`Recoverable Items` vol door Litigation Hold of Retention Policy**: schakel hold nooit zelf uit; escaleer naar tweedelijns/compliancebeheer of activeer het archief met auto-expanding.

```powershell change
Enable-Mailbox -Identity "p.jansen@contoso.nl" -Archive
Start-ManagedFolderAssistant -Identity "p.jansen@contoso.nl"
```

> [!VERIFIEER] De exacte mailboxlimiet (50 GB versus 100 GB) en het recht op een Online Archive of Auto-Expanding Archive hangen af van de toegewezen Microsoft 365-licentie (zoals Business Basic/Standard, E3 of Exchange Online Plan 2). Controleer de licentie eerst in het Microsoft 365 Admin Center.

## Voorbeeld

Analyse uitgevoerd vanaf beheerserver `SRV-ADM01` (`10.20.10.5`) voor gebruiker `p.jansen@contoso.nl` die geen bijlagen meer kon verzenden.

```text output
PS C:\Scripts> Get-Mailbox -Identity "p.jansen@contoso.nl" | Select-Object UserPrincipalName, ProhibitSendQuota, ArchiveStatus, LitigationHoldEnabled

UserPrincipalName   ProhibitSendQuota ArchiveStatus LitigationHoldEnabled
-----------------   ----------------- ------------- ---------------------
p.jansen@contoso.nl 49.5 GB           None          False

PS C:\Scripts> Get-MailboxStatistics -Identity "p.jansen@contoso.nl" | Select-Object DisplayName, TotalItemSize, TotalDeletedItemSize

DisplayName TotalItemSize             TotalDeletedItemSize
----------- -------------             --------------------
Piet Jansen 49.21 GB (52,838,834,176) 1.14 GB (1,224,065,024)

PS C:\Scripts> Enable-Mailbox -Identity "p.jansen@contoso.nl" -Archive
PS C:\Scripts> Start-ManagedFolderAssistant -Identity "p.jansen@contoso.nl"
```

## Veelvoorkomende fouten

- Alleen grote e-mails laten verwijderen terwijl `Verwijderde items` en `Herstelbare items` vol blijven staan, waardoor geen ruimte vrijkomt.
- Een Litigation Hold of Microsoft Purview-retentiebeleid uitschakelen zonder toestemming: dit kan juridische en compliance-eisen schenden.
- Denken dat het aanzetten van `Enable-Mailbox -Archive` direct alle ruimte vrijmaakt: het verplaatsen van e-mails via de Managed Folder Assistant kan enkele uren tot een dag duren.
- Het lokale `.ost`-limiet van 50 GB verwarren met de cloudlimiet van 100 GB bij Exchange Online Plan 2.

## Controle achteraf

Controleer na het activeren van het archief en het draaien van de Managed Folder Assistant (of na het opschonen van `Verwijderde items`) opnieuw met `Get-MailboxStatistics` en `Get-MailboxStatistics -Archive` of de gebruikte opslag van het primaire postvak daalt onder `ProhibitSendQuota`. Laat de gebruiker daarna een testmail verzenden en ontvangen om te bevestigen dat de blokkade is opgeheven.
