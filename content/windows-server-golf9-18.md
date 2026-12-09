---
id: wsrv-exo-dkim-spf-dmarc-configureren
title: SPF, DKIM en DMARC inrichten en verifiëren in Exchange Online
category: windows-server
subcategory: Exchange Online
description: Configureer SPF, DKIM en DMARC voor een eigen domein in Exchange Online en controleer de DNS-records om spoofing en bezorgingsproblemen te voorkomen.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, Exchange Online, DNS]
tags: [exchange online, spf, dkim, dmarc, dns, e-mailbeveiliging, anti-spoofing, resolve-dnsname, powershell]
wp: [B1-K2-W1, P2-K2-W1]
related: [exchange-online-mailbox-beheer, m365-tenant-basis-domeinen-licenties, wsrv-exo-connectors-smtp-relay-onprem, wsrv-m365-defender-quarantine-anti-phishing]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zonder correcte e-mailauthenticatie kunnen aanvallers e-mail versturen namens jouw bedrijfsdomein en worden legitieme berichten door ontvangende mailservers als spam gemarkeerd of geweigerd. Voor een Windows-beheerder die een hybride of cloud-only Microsoft 365-omgeving beheert, vormen SPF, DKIM en DMARC de verplichte basislaag voor betrouwbare mailflow.

SPF bepaalt welke mailservers namens het domein mogen verzenden, DKIM voorziet uitgaande berichten van een cryptografische handtekening via Exchange Online en DMARC vertelt ontvangers wat ze moeten doen wanneer SPF en DKIM falen. Met de `ExchangeOnlineManagement`-module en `Resolve-DnsName` richt je deze keten reproduceerbaar in en controleer je de publieke DNS-publicatie vanaf een Windows-beheerstation.

| Protocol | DNS-recordtype | Doel in Exchange Online | Aanbevolen instelling |
| --- | --- | --- | --- |
| SPF | `TXT` op domeinroot (`@`) | Autoriseert verzendende IP's en M365 | `v=spf1 include:spf.protection.outlook.com -all` |
| DKIM | Twee `CNAME`-records (`selector1`, `selector2`) | Cryptografische ondertekening per domein | Ondertekening inschakelen na DNS-propagatie |
| DMARC | `TXT` op `_dmarc.<domein>` | Beleid en rapportage bij authenticatiefout | Start met `p=none`, schaal op naar `p=quarantine` / `p=reject` |

Start bij bestaande productieomgevingen altijd met DMARC in monitoringmodus (`p=none`) en een `rua`-rapportageadres. Zo ontdek je eerst onbekende verzenders zoals facturatiesystemen of webservers voordat je berichten laat blokkeren.

## Stappenplan

Maak eerst verbinding met Exchange Online en controleer welke geaccepteerde domeinen actief zijn en wat de huidige DKIM-status is.

```powershell safe
Import-Module ExchangeOnlineManagement
Connect-ExchangeOnline -UserPrincipalName "admin@contoso.nl"

Get-AcceptedDomain | Select-Object DomainName, DomainType, Default
Get-DkimSigningConfig | Select-Object Domain, Enabled, Selector1CNAME, Selector2CNAME
```

Als er voor een eigen domein nog geen DKIM-configuratie bestaat, maak je deze aan zonder ondertekening direct te activeren. Daarna lees je de twee gegenereerde CNAME-doelwaarden uit om die bij de externe DNS-provider aan te maken.

```powershell change admin
# DKIM-configuratie voorbereiden voor contoso.nl
New-DkimSigningConfig -DomainName "contoso.nl" -Enabled $false

# Exacte CNAME-waarden opvragen voor DNS-beheer
Get-DkimSigningConfig -Identity "contoso.nl" |
    Select-Object Domain, Selector1CNAME, Selector2CNAME
```

Publiceer vervolgens bij de DNS-provider de volgende records voor `contoso.nl`:
- `TXT` op `@`: `v=spf1 include:spf.protection.outlook.com -all`
- `CNAME` op `selector1._domainkey`: waarde uit `Selector1CNAME`
- `CNAME` op `selector2._domainkey`: waarde uit `Selector2CNAME`
- `TXT` op `_dmarc`: `v=DMARC1; p=none; pct=100; rua=mailto:dmarc-reports@contoso.nl; adkim=r; aspf=r`

Zodra beide DKIM CNAME-records publiek vindbaar zijn, schakel je DKIM-ondertekening in Exchange Online in. Periodieke sleutelrotatie voer je uit met `Rotate-DkimSigningConfig`.

```powershell change admin
Set-DkimSigningConfig -Identity "contoso.nl" -Enabled $true
```

## Voorbeeld

Onderstaande uitvoer toont het opvragen van de DKIM-configuratie en het controleren van de DNS-records vanaf beheerstation `SRV-MGMT01`.

```text output
PS C:\> Get-DkimSigningConfig -Identity "contoso.nl" | Format-List Domain,Enabled,Selector1CNAME,Selector2CNAME

Domain         : contoso.nl
Enabled        : True
Selector1CNAME : selector1-contoso-nl._domainkey.contoso.t-v1.dkim.mail.microsoft
Selector2CNAME : selector2-contoso-nl._domainkey.contoso.t-v1.dkim.mail.microsoft

PS C:\> Resolve-DnsName -Name "contoso.nl" -Type TXT | Where-Object { $_.Strings -like "v=spf1*" } | Select-Object Name, Strings

Name       Strings
----       -------
contoso.nl {v=spf1 include:spf.protection.outlook.com -all}

PS C:\> Resolve-DnsName -Name "_dmarc.contoso.nl" -Type TXT | Select-Object Name, Strings

Name              Strings
----              -------
_dmarc.contoso.nl {v=DMARC1; p=none; pct=100; rua=mailto:dmarc-reports@contoso.nl; adkim=r; aspf=r}
```

## Veelvoorkomende fouten

- **Meerdere SPF TXT-records op hetzelfde domein:** Meer dan één `v=spf1`-record levert een `PermError` op waardoor SPF volledig faalt. Combineer alle verzenders in één enkel SPF-record.
- **Overschrijden van de limiet van 10 DNS-lookups in SPF:** Mechanismen zoals `include`, `a` en `mx` tellen mee voor de limiet van 10 lookups. Verwijder verouderde diensten of gebruik statische `ip4`-vermeldingen voor eigen servers.
- **DKIM inschakelen voordat CNAME-records zijn gepropageerd:** `Set-DkimSigningConfig -Enabled $true` faalt met een DNS-fout als `selector1._domainkey` of `selector2._domainkey` nog niet publiek oplosbaar is.
- **Te snel naar `p=reject` overschakelen:** On-premises applicaties of cloud-SaaS-diensten die nog niet via SPF/DKIM zijn geautoriseerd worden direct geweigerd bij ontvangers.

## Controle achteraf

Verifieer vanaf PowerShell met een publieke DNS-resolver (bijvoorbeeld `1.1.1.1`) of SPF, beide DKIM-selectors en DMARC correct zijn gepubliceerd en controleer de DKIM-status in Exchange Online.

```powershell safe
Resolve-DnsName -Name "contoso.nl" -Type TXT -Server 1.1.1.1 | Select-Object Name, Strings
Resolve-DnsName -Name "selector1._domainkey.contoso.nl" -Type CNAME -Server 1.1.1.1 | Select-Object Name, NameHost
Resolve-DnsName -Name "selector2._domainkey.contoso.nl" -Type CNAME -Server 1.1.1.1 | Select-Object Name, NameHost
Resolve-DnsName -Name "_dmarc.contoso.nl" -Type TXT -Server 1.1.1.1 | Select-Object Name, Strings

Get-DkimSigningConfig -Identity "contoso.nl" | Select-Object Domain, Enabled, Status, LastChecked
```

Controleer dat beide CNAME-records naar de exacte `Selector1CNAME`- en `Selector2CNAME`-waarden wijzen en dat `Enabled` op `True` staat. Stuur tot slot een testbericht naar een extern testadres en controleer in de e-mailheaders dat `spf=pass`, `dkim=pass` en `dmarc=pass` worden gerapporteerd.
---
id: wsrv-exo-message-trace-mailflow-diagnose
title: Mailflow-problemen onderzoeken met Exchange Online Message Trace
category: windows-server
subcategory: Exchange Online
description: Gebruik Exchange Online Message Trace via PowerShell om vertraagde, geweigerde of in quarantaine geplaatste e-mails gericht te analyseren.
kind: troubleshooting
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, Exchange Online]
tags: [exchange online, message trace, mailflow, troubleshooting, get-messagetrace, historical search, transport rules, powershell]
wp: [B1-K2-W2, P2-K1-W2]
related: [windows-server-exchange-online-transport-rules-mailflow, exchange-online-mailbox-beheer, wsrv-m365-defender-quarantine-anti-phishing, wsrv-exo-connectors-smtp-relay-onprem]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer gebruikers melden dat een belangrijke e-mail nooit is aangekomen of met vertraging wordt bezorgd, biedt Exchange Online Message Trace direct inzicht in de volledige route van het bericht. Je ziet binnen enkele seconden of een bericht is afgeleverd, tegengehouden door een transportregel, geblokkeerd door anti-spamfiltering of is blijven hangen op een externe connector.

Via PowerShell filter je sneller en nauwkeuriger op verzender, ontvanger, tijdvak en status dan in het Exchange Admin Center (EAC). Voor recente berichten (tot 10 dagen terug) krijg je direct resultaat met `Get-MessageTrace` en `Get-MessageTraceDetail`; voor oudere gegevens (tot 90 dagen) start je een asynchrone rapportage met `Start-HistoricalSearch`.

| Cmdlet | Tijdsbereik | Resultaatvorm | Typisch gebruik |
| --- | --- | --- | --- |
| `Get-MessageTrace` | Laatste 10 dagen | Direct in console | Overzicht van status (`Delivered`, `Failed`, `Quarantined`) |
| `Get-MessageTraceDetail` | Laatste 10 dagen | Direct in console | Stap-voor-stap gebeurtenissen, transportregels en foutcodes |
| `Start-HistoricalSearch` | 10 tot 90 dagen | CSV-rapport (achtergrond) | Audit of oudere mailflow-incidenten onderzoeken |
| `Get-HistoricalSearch` | N.v.t. | Status en download-URL | Voortgang van lopende historische zoekopdrachten volgen |

Let erop dat Message Trace alle tijdstempels standaard in UTC verwerkt. Reken lokale Nederlandse tijden (CET/CEST) om naar UTC of gebruik `(Get-Date).ToUniversalTime()` om gemiste resultaten te voorkomen.

## Stappenplan

Verbind met Exchange Online en vraag eerst de berichten van de afgelopen 48 uur op voor een specifieke verzender of ontvanger.

```powershell safe
Import-Module ExchangeOnlineManagement
Connect-ExchangeOnline -UserPrincipalName "admin@contoso.nl"

$start = (Get-Date).AddHours(-48).ToUniversalTime()
$einde = (Get-Date).ToUniversalTime()

$traces = Get-MessageTrace -RecipientAddress "financien@contoso.nl" `
    -StartDate $start -EndDate $einde

$traces | Select-Object Received, SenderAddress, RecipientAddress, Subject, Status, MessageTraceId |
    Format-Table -AutoSize
```

Zodra je het verdachte bericht hebt gevonden, gebruik je de `MessageTraceId` en het ontvangeradres om alle verwerkingsstappen, toegepaste transportregels en SMTP-foutcodes op te vragen.

```powershell safe
$traceId = "9f2a1c44-8b10-4f7c-a3e1-08dd12345678"

Get-MessageTraceDetail -MessageTraceId $traceId -RecipientAddress "financien@contoso.nl" |
    Select-Object Date, Event, Action, Detail |
    Format-Table -Wrap
```

Als het incident langer dan 10 dagen geleden plaatsvond, start je een historische zoekopdracht en controleer je daarna de status tot het rapport gereed is.

```powershell change admin
Start-HistoricalSearch -ReportTitle "Onderzoek-Factuur-Nov2026" `
    -StartDate (Get-Date).AddDays(-30).ToUniversalTime() `
    -EndDate (Get-Date).AddDays(-10).ToUniversalTime() `
    -ReportType MessageTrace `
    -RecipientAddress "financien@contoso.nl" `
    -NotifyAddress "admin@contoso.nl"
```

## Voorbeeld

Onderstaande uitvoer toont een bericht dat door een transportregel is omgeleid of geweigerd en hoe `Get-MessageTraceDetail` direct de regelnaam en foutmelding blootlegt.

```text output
PS C:\> Get-MessageTrace -RecipientAddress "financien@contoso.nl" -StartDate $start -EndDate $einde | Format-Table Received,SenderAddress,Status,Subject -AutoSize

Received             SenderAddress         Status      Subject
--------             -------------         ------      -------
09-12-2026 08:14:22  factuur@leverancier.nl Failed      Factuur 2026-4412
09-12-2026 09:02:11  noreply@bank-demo.nl   Quarantined Bevestiging betaling

PS C:\> Get-MessageTraceDetail -MessageTraceId "9f2a1c44-8b10-4f7c-a3e1-08dd12345678" -RecipientAddress "financien@contoso.nl" | Format-Table Date,Event,Detail -Wrap

Date                 Event      Detail
----                 -----      ------
09-12-2026 08:14:22  Receive    Message received by: AMS0EPF000001A2.mail.protection.outlook.com
09-12-2026 08:14:23  Fail       Reason: [{LED=550 5.7.1 TRANSPORT.RULES.RejectMessage; the message was rejected by organization policy}]
```

## Veelvoorkomende fouten

- **Geen resultaten door tijdzoneverschil:** PowerShell-datums zonder `.ToUniversalTime()` kunnen uren verschoven zijn ten opzichte van UTC, waardoor recente berichten buiten het zoekvenster vallen.
- **Verkeerde ontvanger gebruikt bij distributiegroepen of aliassen:** Wanneer een bericht naar een distributiegroep of alias is gestuurd, wordt het gesplitst (`Expand`). Zoek eerst op verzender of `MessageId` om het oorspronkelijke bericht te vinden.
- **Bericht staat helemaal niet in Message Trace:** Als een verzendende server al tijdens de SMTP-handshake is geweigerd (bijvoorbeeld door een ongeldige TLS-sessie of IP-blokkade) of nooit bij Exchange Online is aangekomen, verschijnt er geen trace. Controleer dan de logs van de verzendende server of MX-records.
- **Resultaten afgekapt bij grote aantallen:** `Get-MessageTrace` retourneert standaard maximaal 1000 regels per pagina. Gebruik `-PageSize 5000` en `-Page` of beperk het tijdvenster.

## Controle achteraf

Controleer bij een geblokkeerd bericht de bijbehorende transportregel of quarantainemelding en verifieer de status van eventuele historische zoekopdrachten.

```powershell safe
Get-TransportRule | Where-Object { $_.State -eq "Enabled" } |
    Select-Object Name, Priority, Mode, RejectMessageReasonText

Get-HistoricalSearch | Select-Object JobId, ReportTitle, Status, ReportStatusDescription
```

Verifieer dat de oorzaak overeenkomt met het gewenste beveiligingsbeleid. Pas na een bewuste aanpassing van een transportregel of connector laat je een nieuw testbericht versturen en controleer je met `Get-MessageTrace` dat de status op `Delivered` staat.
---
id: wsrv-exo-retention-policies-litigation-hold
title: Retention Policies, Archive Mailbox en Litigation Hold configureren
category: windows-server
subcategory: Exchange Online
description: Richt Exchange Online bewaarbeleid, online archiefpostvakken en Litigation Hold in om mailboxgroei te beheersen en te voldoen aan wettelijke bewaarplichten.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, Exchange Online, Microsoft Purview]
tags: [exchange online, retention policy, archive mailbox, litigation hold, compliance, managed folder assistant, mailbox, powershell]
wp: [B1-K2-W1, P2-K2-W1]
related: [exchange-online-mailbox-beheer, wsrv-m365-purview-audit-log-onderzoek, m365-tenant-basis-domeinen-licenties]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Postvakken van medewerkers en gedeelde mailboxen bereiken na verloop van tijd hun opslaglimiet, terwijl organisaties tegelijkertijd e-mail voor fiscale of juridische audits moeten bewaren. In Exchange Online combineer je hiervoor een Archive Mailbox (In-Place Archive) met Retention Policies (MRM-tags) en Litigation Hold.

Een Retention Policy verplaatst oudere items automatisch naar het online archief of verwijdert ze na een vastgestelde periode, uitgevoerd door de Managed Folder Assistant. Litigation Hold voorkomt dat gewijzigde of verwijderde berichten definitief uit de map `Recoverable Items` verdwijnen, zelfs wanneer een gebruiker zijn prullenbak leegt.

| Onderdeel | Functie | Effect op gebruiker | Belangrijke aandachtspunten |
| --- | --- | --- | --- |
| Archive Mailbox | Extra opslag voor oudere e-mail | Zichtbaar als apart archief in Outlook | Auto-expanding archive vereist passende licentie |
| Retention Policy Tag (`DPT`/`RPT`/`Personal`) | Definieert actie (`MoveToArchive` of `DeleteAndAllowRecovery`) | Automatisch of handmatig per map | Koppel tags eerst aan een Retention Policy |
| Litigation Hold | Bewaart alle versies en verwijderde items | Onzichtbaar voor gebruiker | Vergroot `Recoverable Items` (100 GB limiet bij hold) |
| `Start-ManagedFolderAssistant` | Triggert directe verwerking van bewaarbeleid | Versnelt verplaatsing naar archief | Normale cyclus loopt automatisch elke 7 dagen |

Controleer vooraf of de gebruiker beschikt over een Exchange Online Plan 2-licentie (of Microsoft 365 E3/E5), omdat zowel Litigation Hold als Auto-Expanding Archive hogere licentie-eisen hebben dan Exchange Online Plan 1.

## Stappenplan

Verbind met Exchange Online en bekijk eerst de bestaande Retention Tags, Retention Policies en de huidige mailboxinstellingen.

```powershell safe
Import-Module ExchangeOnlineManagement
Connect-ExchangeOnline -UserPrincipalName "admin@contoso.nl"

Get-RetentionPolicy | Select-Object Name, RetentionPolicyTagLinks
Get-Mailbox -Identity "j.devries@contoso.nl" |
    Select-Object DisplayName, RetentionPolicy, ArchiveStatus, LitigationHoldEnabled, LitigationHoldDuration
```

Maak een nieuwe Default Policy Tag (DPT) aan die e-mail ouder dan 2 jaar (730 dagen) automatisch naar het online archief verplaatst, koppel deze aan een eigen Retention Policy en pas het beleid toe op het postvak.

```powershell change admin
# Nieuwe tag voor verplaatsen naar archief na 2 jaar
New-RetentionPolicyTag -Name "Contoso-Archive-2Jaar" `
    -Type All `
    -AgeLimitForRetention 730 `
    -RetentionEnabled $true `
    -RetentionAction MoveToArchive

# Nieuwe Retention Policy aanmaken met de tag
New-RetentionPolicy -Name "Contoso-Standaard-Archiefbeleid" `
    -RetentionPolicyTagLinks "Contoso-Archive-2Jaar"

# Online archief inschakelen en beleid + Litigation Hold (7 jaar) activeren
Enable-Mailbox -Identity "j.devries@contoso.nl" -Archive
Set-Mailbox -Identity "j.devries@contoso.nl" `
    -RetentionPolicy "Contoso-Standaard-Archiefbeleid" `
    -LitigationHoldEnabled $true `
    -LitigationHoldDuration 2555
```

Forceer daarna de verwerking door de Managed Folder Assistant zodat het nieuwe beleid direct wordt opgepakt in plaats van tot 7 dagen te wachten.

```powershell change admin
Start-ManagedFolderAssistant -Identity "j.devries@contoso.nl"
```

## Voorbeeld

Onderstaande uitvoer toont de mailboxeigenschappen na het inschakelen van het online archief, de nieuwe Retention Policy en een Litigation Hold van 7 jaar (2555 dagen).

```text output
PS C:\> Get-Mailbox -Identity "j.devries@contoso.nl" | Format-List DisplayName,RetentionPolicy,ArchiveStatus,LitigationHoldEnabled,LitigationHoldDuration

DisplayName            : Jan de Vries
RetentionPolicy        : Contoso-Standaard-Archiefbeleid
ArchiveStatus          : Active
LitigationHoldEnabled  : True
LitigationHoldDuration : 2555.00:00:00

PS C:\> Get-MailboxStatistics -Identity "j.devries@contoso.nl" -Archive | Select-Object DisplayName,ItemCount,TotalItemSize

DisplayName                       ItemCount TotalItemSize
-----------                       --------- -------------
In-Place Archive - Jan de Vries        1428 1.84 GB (1,975,684,956 bytes)
```

## Veelvoorkomende fouten

- **Archive blijft leeg na het toewijzen van de Retention Policy:** De Managed Folder Assistant verwerkt mailboxen standaard eenmaal per 7 dagen en slaat mailboxen kleiner dan 10 MB soms over. Start de verwerking expliciet met `Start-ManagedFolderAssistant`.
- **Map `Recoverable Items` loopt vol bij Litigation Hold:** Als een mailbox veel mutaties heeft en geen archief gebruikt, raakt de `Recoverable Items`-map vol (100 GB). Schakel het archief in en zorg dat `AutoExpandingArchive` wordt geactiveerd voor grote postvakken.
- **Verwarring tussen MRM Retention Policies en Microsoft Purview Retention Policies:** Klassieke Exchange Retention Policies (MRM) zijn bedoeld voor archivering en mapbeheer, terwijl Purview Retention Policies leidend zijn voor organisatiebrede compliance-bewaring.
- **Litigation Hold instellen op een postvak zonder juiste licentie:** Het commando faalt of leidt tot compliance-waarschuwingen als de gebruiker geen Exchange Online Plan 2 of Exchange Online Archiving add-on heeft.

## Controle achteraf

Controleer de status van de mailbox, de grootte van `Recoverable Items` en de archiefstatistieken met alleen-lezen cmdlets.

```powershell safe
Get-Mailbox -Identity "j.devries@contoso.nl" |
    Select-Object UserPrincipalName, ArchiveStatus, AutoExpandingArchiveEnabled, RetentionPolicy, LitigationHoldEnabled, LitigationHoldDuration

Get-MailboxFolderStatistics -Identity "j.devries@contoso.nl" -FolderScope RecoverableItems |
    Select-Object Name, ItemsInFolder, FolderAndSubfolderSize
```

Controleer dat `ArchiveStatus` op `Active` staat, `LitigationHoldEnabled` op `True` en dat de grootte van `Recoverable Items` ruim onder de limiet blijft.
---
id: wsrv-exo-connectors-smtp-relay-onprem
title: Veilige SMTP-relay van on-premises Windows Server naar Exchange Online
category: windows-server
subcategory: Exchange Online
description: Configureer een Exchange Online Inbound Connector voor veilige SMTP-relay vanaf on-premises Windows Servers, applicaties en multifunctionals zonder zwakke basisauthenticatie.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, Exchange Online, SMTP]
tags: [exchange online, smtp relay, inbound connector, tls, spf, windows server, mailflow, powershell]
wp: [B1-K2-W1, P2-K1-W1]
related: [wsrv-exo-dkim-spf-dmarc-configureren, wsrv-exo-message-trace-mailflow-diagnose, windows-server-exchange-online-transport-rules-mailflow]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Veel on-premises Windows Servers, monitoringtools, ERP-applicaties en netwerkprinters moeten automatisch e-mail versturen (zoals meldingen of facturen) via Exchange Online. Omdat Microsoft Basic Authentication voor SMTP AUTH steeds verder uitfaseert en gedeelde serviceaccounts met wachtwoorden een beveiligingsrisico vormen, is een IP- of certificaatgebaseerde SMTP-relay via een Exchange Online Inbound Connector de aanbevolen methode voor vaste bedrijfsservers.

Bij SMTP-relay verbindt de on-premises server (of een interne IIS/Postfix-relayserver) over poort 25 met het MX-eindpunt van jouw Microsoft 365-domein (bijvoorbeeld `contoso-nl.mail.protection.outlook.com`). De Inbound Connector herkent het publieke vaste IP-adres of het TLS-clientcertificaat, accepteert het bericht en bezorgt het zowel intern als naar externe ontvangers.

| Methode | Poort | Authenticatie | Geschikt voor | Beperking |
| --- | --- | --- | --- | --- |
| Exchange Online SMTP Relay (Connector) | 25 | Vast publiek IP-adres of TLS-certificaat | On-premises servers, ERP, centrale relay | Vereist vast IP-adres + SPF-update |
| Direct Send | 25 | Geen | Interne meldingen (alleen eigen domein) | Kan niet naar externe ontvangers mailen |
| SMTP AUTH (OAuth 2.0) | 587 | Mailbox-identiteit + OAuth | Moderne cloud-aware applicaties | Vereist gelicentieerde mailbox |

Configureer bij voorkeur één centrale interne relayserver of een beperkte lijst met statische publieke WAN-IP's en voeg dat IP-adres direct toe aan het SPF-record van het domein (`ip4:<publiek-ip>`), zodat ontvangers de berichten vertrouwen.

## Stappenplan

Controleer eerst vanaf de Windows Server (bijvoorbeeld `SRV-APP01`) wat het MX-record van je Exchange Online-domein is en of uitgaand verkeer op TCP-poort 25 niet door de firewall of ISP wordt geblokkeerd.

```powershell safe
Resolve-DnsName -Name "contoso.nl" -Type MX | Select-Object Name, NameExchange, Preference
Test-NetConnection -ComputerName "contoso-nl.mail.protection.outlook.com" -Port 25
```

Maak daarna in Exchange Online een Inbound Connector aan die berichten vanaf jouw vaste publieke IP-adres (hier voorbeeldadres `203.0.113.25`) toestaat en TLS afdwingt.

```powershell change admin
Import-Module ExchangeOnlineManagement
Connect-ExchangeOnline -UserPrincipalName "admin@contoso.nl"

New-InboundConnector -Name "OnPrem-SMTP-Relay-Kantoor" `
    -ConnectorType OnPremises `
    -SenderDomains "*" `
    -SenderIPAddresses "203.0.113.25" `
    -RestrictDomainsToIPAddresses $true `
    -RequireTls $true `
    -Enabled $true
```

Stuur vervolgens vanaf de on-premises Windows Server een testbericht met TLS via het MX-eindpunt van Exchange Online om de relay naar zowel een intern als extern adres te testen.

```powershell safe
$smtpServer = "contoso-nl.mail.protection.outlook.com"
$mail = New-Object System.Net.Mail.MailMessage
$mail.From = "noreply@contoso.nl"
$mail.To.Add("beheer@contoso.nl")
$mail.Subject = "SMTP Relay Test vanaf SRV-APP01"
$mail.Body = "Dit is een geautomatiseerde test via de Exchange Online Inbound Connector."

$client = New-Object System.Net.Mail.SmtpClient($smtpServer, 25)
$client.EnableSsl = $true
$client.Send($mail)
```

## Voorbeeld

Onderstaande uitvoer toont de netwerkcontrole op poort 25 vanaf `SRV-APP01` en de aangemaakte Inbound Connector in Exchange Online.

```text output
PS C:\> Test-NetConnection -ComputerName "contoso-nl.mail.protection.outlook.com" -Port 25

ComputerName     : contoso-nl.mail.protection.outlook.com
RemoteAddress    : 52.101.68.18
RemotePort       : 25
InterfaceAlias   : Ethernet0
SourceAddress    : 10.10.20.15
TcpTestSucceeded : True

PS C:\> Get-InboundConnector -Identity "OnPrem-SMTP-Relay-Kantoor" | Format-List Name,Enabled,RequireTls,SenderIPAddresses,RestrictDomainsToIPAddresses

Name                         : OnPrem-SMTP-Relay-Kantoor
Enabled                      : True
RequireTls                   : True
SenderIPAddresses            : {203.0.113.25}
RestrictDomainsToIPAddresses : True
```

## Veelvoorkomende fouten

- **Uitgaande poort 25 geblokkeerd door firewall of ISP:** Veel zakelijke firewalls blokkeren poort 25 standaard voor interne subnets. Sta poort 25 uitsluitend toe vanaf het interne IP-adres van de specifieke relayserver richting Exchange Online.
- **Fout `550 5.7.64 TenantAttribution; Relay Access Denied`:** Het publieke IP-adres waarmee de server naar buiten gaat (NAT-adres) komt niet overeen met `SenderIPAddresses` in de Inbound Connector, of het verzenddomein is geen geaccepteerd domein in de tenant.
- **Berichten komen in spam door ontbrekend SPF-record:** Vergeet niet het publieke IP-adres (`ip4:203.0.113.25`) toe te voegen aan het SPF-record van `contoso.nl`.
- **Verouderde TLS-versie op Windows Server:** Exchange Online vereist minimaal TLS 1.2. Zorg dat `.NET Framework` en Schannel op de Windows Server TLS 1.2 ondersteunen.

## Controle achteraf

Controleer in Exchange Online of de connector actief is en verifieer via Message Trace dat het testbericht succesvol met TLS is ontvangen en bezorgd.

```powershell safe
Get-InboundConnector -Identity "OnPrem-SMTP-Relay-Kantoor" |
    Select-Object Name, Enabled, RequireTls, SenderIPAddresses

Get-MessageTrace -SenderAddress "noreply@contoso.nl" `
    -StartDate (Get-Date).AddHours(-1).ToUniversalTime() `
    -EndDate (Get-Date).ToUniversalTime() |
    Select-Object Received, SenderAddress, RecipientAddress, Status
```

Controleer dat de status `Delivered` is en dat het verzendende IP-adres overeenkomt met het geautoriseerde WAN-IP in de connector.
---
id: wsrv-intune-win32-app-packaging-uitrol
title: Win32-applicaties verpakken (.intunewin) en uitrollen in Intune
category: windows-server
subcategory: Microsoft Intune
description: Verpak Windows-installatiebestanden tot een .intunewin-pakket met de Intune Win32 Content Prep Tool en stel betrouwbare installatie- en detectieregels in.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, Microsoft Intune, Win32]
tags: [intune, win32 app, intunewin, intunewinapputil, detectieregel, msiexec, software-uitrol, powershell]
wp: [B1-K2-W1, P2-K1-W1]
related: [intune-apparaatbeheer-concept, intune-windows-autopilot-uitrol-concept, wsrv-intune-remediation-scripts-proactief]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voor het geautomatiseerd uitrollen van MSI- en EXE-applicaties op Windows-werkstations via Microsoft Intune is het Win32-app-model de standaard. In tegenstelling tot losse LOB-apps (Line-of-Business) ondersteunen Win32-apps afhankelijkheden, voorwaarden, aangepaste PowerShell-installatiescripts en flexibele detectieregels, en veroorzaken ze geen conflicten tijdens Windows Autopilot.

Om een Win32-applicatie naar Intune te uploaden verpak je de bronmap eerst met Microsofts `IntuneWinAppUtil.exe` tot een versleuteld `.intunewin`-bestand. Daarna configureer je in Intune het stille installatiecommando, het verwijdercommando en een nauwkeurige detectieregel zodat de Intune Management Extension (IME) betrouwbaar kan vaststellen of de installatie geslaagd is.

| Onderdeel | Voorbeeldwaarde | Doel |
| --- | --- | --- |
| Bronmap (`-c`) | `C:\Packaging\7Zip\Source` | Bevat alle setupbestanden en eventuele installatiescripts |
| Setupbestand (`-s`) | `7z2408-x64.msi` | Hoofdbestand dat in het pakket wordt geregistreerd |
| Uitvoermap (`-o`) | `C:\Packaging\7Zip\Output` | Doelmap voor het gegenereerde `.intunewin`-bestand |
| Detectieregel | MSI ProductCode, bestandsversie of registerwaarde | Voorkomt eindeloze herinstallaties door IME |

Test elk stil installatie- en verwijdercommando eerst lokaal op een schone Windows-testmachine onder de `SYSTEM`-context voordat je het pakket uploadt naar Intune.

## Stappenplan

Maak op je packaging-werkstation een overzichtelijke mappenstructuur aan en controleer of het installatiebestand en `IntuneWinAppUtil.exe` aanwezig zijn.

```powershell safe
Get-ChildItem -Path "C:\Packaging\7Zip\Source"
Get-Item -Path "C:\Tools\IntuneWinAppUtil.exe" | Select-Object Name, Length, LastWriteTime
```

Genereer vervolgens het `.intunewin`-pakket met de Intune Win32 Content Prep Tool.

```powershell change admin
New-Item -Path "C:\Packaging\7Zip\Output" -ItemType Directory -Force | Out-Null

& "C:\Tools\IntuneWinAppUtil.exe" `
    -c "C:\Packaging\7Zip\Source" `
    -s "7z2408-x64.msi" `
    -o "C:\Packaging\7Zip\Output" `
    -q
```

Test het stille installatiecommando lokaal en lees direct daarna de exacte MSI `IdentifyingNumber` (ProductCode) of de installatiewaarden uit het Windows-register voor de detectieregel in Intune.

```powershell change admin
Start-Process -FilePath "msiexec.exe" `
    -ArgumentList '/i "C:\Packaging\7Zip\Source\7z2408-x64.msi" /qn /norestart' `
    -Wait -NoNewWindow
```

Vraag de exacte registergegevens en productversie op om een waterdichte detectieregel te bouwen.

```powershell safe
$paden = @(
    "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*",
    "HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*"
)
Get-ItemProperty -Path $paden -ErrorAction SilentlyContinue |
    Where-Object { $_.DisplayName -like "*7-Zip*" } |
    Select-Object DisplayName, DisplayVersion, PSChildName, UninstallString
```

Upload daarna `7z2408-x64.intunewin` in het Intune Admin Center onder **Apps > Windows > Add > Windows app (Win32)**, vul het installatiecommando (`msiexec /i "7z2408-x64.msi" /qn /norestart`) en de detectieregel in, en wijs de app toe aan een testgroep.

## Voorbeeld

Onderstaande uitvoer toont het verpakken van het installatiebestand en het ophalen van de exacte ProductCode en versie uit het register op testmachine `WKS-PACK01`.

```text output
PS C:\> & "C:\Tools\IntuneWinAppUtil.exe" -c "C:\Packaging\7Zip\Source" -s "7z2408-x64.msi" -o "C:\Packaging\7Zip\Output" -q
Validating parameters
Validated parameters with 11 milliseconds
Compressing the source folder 'C:\Packaging\7Zip\Source' to 'C:\Users\admin\AppData\Local\Temp\7z2408-x64.intunewin'
Calculated size for folder 'C:\Packaging\7Zip\Source' is 1966080 with 14 milliseconds
File 'C:\Packaging\7Zip\Output\7z2408-x64.intunewin' has been generated successfully

DisplayName    : 7-Zip 24.08 (x64 edition)
DisplayVersion : 24.08.00.0
PSChildName    : {23170F69-40C1-2702-2408-000001000000}
UninstallString: MsiExec.exe /I{23170F69-40C1-2702-2408-000001000000}
```

## Veelvoorkomende fouten

- **App installeert wel maar Intune meldt `Failed` (`0x87D1041C`):** De applicatie is geïnstalleerd, maar de detectieregel vindt het verwachte bestand, de registerwaarde of de MSI-ProductCode niet terug. Controleer of de 32-bit vs. 64-bit registerlocatie (`WOW6432Node`) klopt.
- **Installatie hangt op achtergrond:** De gebruikte schakeloptie voor stille installatie (`/qn`, `/S` of `/verysilent`) is onjuist waardoor het setupvenster in sessie 0 op gebruikersinvoer wacht tot de time-out van 60 minuten verstrijkt.
- **Verkeerde installatiecontext (User vs. System):** Applicaties die naar `C:\Program Files` of `HKLM` schrijven moeten in `System`-context draaien; alleen profielgebonden apps horen in `User`-context.
- **Tijdelijke bestanden of oude installers mee verpakt in de bronmap:** `IntuneWinAppUtil.exe` pakt de volledige inhoud van `-c` in. Houd de bronmap schoon zodat het pakket klein en snel blijft.

## Controle achteraf

Controleer op een doelwerkstation de status van de Intune Management Extension-service en inspecteer de recente logregels rondom de app-installatie en detectie.

```powershell safe
Get-Service -Name "IntuneManagementExtension" | Select-Object Name, Status, StartType

Get-Content -Path "C:\ProgramData\Microsoft\IntuneManagementExtension\Logs\IntuneManagementExtension.log" -Tail 40 |
    Select-String -Pattern "Win32App|Detection|ExitCode"
```

Verifieer dat de exitcode `0` (of `3010` bij herstart vereist) is en dat de detectieregel na installatie `Detected` teruggeeft.
---
id: wsrv-intune-gpo-analytics-migratie
title: On-premises GPO's analyseren en migreren met Intune Group Policy Analytics
category: windows-server
subcategory: Microsoft Intune
description: Exporteer Active Directory Group Policy Objects naar XML en analyseer welke instellingen direct migreerbaar zijn naar de Microsoft Intune Settings Catalog.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, Group Policy, Microsoft Intune]
tags: [group policy, gpo, intune, group policy analytics, settings catalog, mdm, migratie, powershell]
wp: [B1-K2-W1, P2-K1-W1]
related: [intune-configuration-profiles-compliance-policies, intune-apparaatbeheer-concept, intune-windows-autopilot-uitrol-concept]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij de overstap van traditioneel Active Directory-beheer naar modern endpointbeheer met Microsoft Intune is het één-op-één kopiëren van tientallen jaren oude GPO's zelden verstandig. Group Policy Analytics in Microsoft Intune helpt je om bestaande GPO's objectief te inventariseren: het toont per GPO welk percentage instellingen direct wordt ondersteund door Windows MDM (CSP's) en welke verouderde of niet-ondersteunde instellingen kunnen vervallen.

Met de PowerShell-module `GroupPolicy` exporteer je op een Windows Server-domeincontroller of beheerstation alle relevante GPO's snel naar XML-bestanden. Na het importeren in Group Policy Analytics zet je ondersteunde instellingen direct om naar één of meerdere schone **Settings Catalog**-profielen in Intune.

| Analyse-uitkomst in Intune | Betekenis | Aanbevolen vervolgstap |
| --- | --- | --- |
| Supported (MDM Support = Yes) | Direct beschikbaar in Settings Catalog | Direct migreren naar nieuw Settings Catalog-profiel |
| Deprecated | Verouderde Windows-instelling | Niet migreren; uitfaseren |
| Not Supported (ADMX-only) | Geen CSP-equivalent in Windows MDM | Beoordelen: vervangen door Intune-alternatief of schrappen |
| Conflicting / Duplicate | Meerdere GPO's sturen dezelfde instelling aan | Consolideren vóór migratie om MDM-conflicten te voorkomen |

Exporteer niet blind alle GPO's uit het domein, maar filter eerst op actieve, gekoppelde GPO's voor werkstations. Niet-gekoppelde of lege GPO's vervuilen de analyse.

## Stappenplan

Inventariseer eerst op een domeincontroller of beheerstation met RSAT welke GPO's actief zijn en aan een OU zijn gekoppeld.

```powershell safe
Import-Module GroupPolicy

Get-GPO -All -Domain "contoso.local" |
    Where-Object { $_.GpoStatus -ne "AllSettingsDisabled" } |
    Select-Object DisplayName, GpoStatus, ModificationTime |
    Sort-Object DisplayName |
    Format-Table -AutoSize
```

Exporteer vervolgens de geselecteerde GPO's naar losse XML-bestanden in een speciale exportmap. Group Policy Analytics vereist het exacte XML-rapportformaat van `Get-GPOReport`.

```powershell change admin
$exportMap = "C:\Exports\GPO-Analytics"
New-Item -Path $exportMap -ItemType Directory -Force | Out-Null

$gpoNamen = @(
    "WKS-BitLocker-Beveiliging",
    "WKS-Edge-Bedrijfsbeleid",
    "WKS-WindowsUpdate-Werkstations"
)

foreach ($naam in $gpoNamen) {
    $veiligeNaam = $naam -replace '[\\/:*?"<>|]', '_'
    $xmlPad = Join-Path -Path $exportMap -ChildPath "$veiligeNaam.xml"
    Get-GPOReport -Name $naam -ReportType Xml -Path $xmlPad -Domain "contoso.local"
}
```

Controleer de grootte van de geëxporteerde XML-bestanden (Intune hanteert een limiet van 4 MB per XML-bestand) voordat je ze uploadt in het Intune Admin Center via **Devices > Manage devices > Group Policy analytics > Import**.

```powershell safe
Get-ChildItem -Path "C:\Exports\GPO-Analytics\*.xml" |
    Select-Object Name, @{Name="SizeKB";Expression={[math]::Round($_.Length / 1KB, 2)}}, LastWriteTime
```

Selecteer na de import in Group Policy Analytics de geanalyseerde GPO's, klik op **Migrate**, vink alleen de benodigde ondersteunde instellingen aan en sla het resultaat op als nieuw **Settings Catalog**-profiel.

## Voorbeeld

Onderstaande uitvoer toont de gegenereerde XML-bestanden op `SRV-DC01.contoso.local` die gereed zijn voor import in Intune Group Policy Analytics.

```text output
PS C:\> Get-ChildItem -Path "C:\Exports\GPO-Analytics\*.xml" | Format-Table Name,@{Name="SizeKB";Expression={[math]::Round($_.Length/1KB,2)}},LastWriteTime -AutoSize

Name                                SizeKB LastWriteTime
----                                ------ -------------
WKS-BitLocker-Beveiliging.xml        28.45 09-12-2026 10:12:04
WKS-Edge-Bedrijfsbeleid.xml         114.80 09-12-2026 10:12:05
WKS-WindowsUpdate-Werkstations.xml   41.12 09-12-2026 10:12:06
```

## Veelvoorkomende fouten

- **Import faalt door bestandsgrootte boven 4 MB:** Grote GPO's met honderden Group Policy Preferences (zoals printers of netwerkdrives) overschrijden soms de 4 MB-limiet. Splits de GPO of exporteer alleen relevante beleidssets.
- **Group Policy Preferences (GPP) worden niet ondersteund:** GPP-items zoals drive mappings, shortcuts en registry preferences hebben geen directe MDM-vertaling. Vervang drive mappings door OneDrive/SharePoint of een Intune Remediation-script.
- **Conflicten op Hybrid Entra Joined apparaten:** Wanneer zowel een on-premises GPO als een gemigreerd Intune-profiel op hetzelfde apparaat actief is, wint standaard de GPO tenzij `MDMWinsOverGP` wordt geconfigureerd. Test gemigreerde profielen eerst in een aparte OU zonder de oude GPO-koppelingen.
- **Custom ADMX-sjablonen ontbreken:** Instellingen uit third-party ADMX-bestanden (zoals Chrome of Adobe) worden pas herkend nadat die ADMX-bestanden eerst in Intune zijn geïmporteerd.

## Controle achteraf

Controleer op een Windows-testapparaat na het toewijzen van het gemigreerde Settings Catalog-profiel de MDM-diagnose en controleer of het XML-exportrapport volledig geldig was.

```powershell safe
# Controleer of de geëxporteerde XML-bestanden geldig zijn en GPO-secties bevatten
Get-ChildItem -Path "C:\Exports\GPO-Analytics\*.xml" | ForEach-Object {
    [xml]$doc = Get-Content -Path $_.FullName
    [PSCustomObject]@{
        Bestand   = $_.Name
        GPONaam   = $doc.GPO.Name
        Aangemaakt = $doc.GPO.CreatedTime
    }
}
```

Genereer daarnaast op het testwerkstation via een verhoogde opdrachtprompt een MDM-diagnoserapport met `mdmdiagnosticstool.exe -area DeviceEnrollment;DeviceProvisioning;Autopilot -zip C:\Temp\MDMDiag.zip` en verifieer in de Intune-rapportage dat de profielstatus op **Succeeded** staat zonder conflicten.
---
id: wsrv-intune-remediation-scripts-proactief
title: Proactieve herstelscripts (Remediations) bouwen in Microsoft Intune
category: windows-server
subcategory: Microsoft Intune
description: Ontwikkel en test Detectie- en Herstelscripts in PowerShell voor Intune Remediations om configuratieafwijkingen op Windows-endpoints automatisch op te lossen.
kind: script
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, Microsoft Intune]
tags: [intune, remediations, proactive remediations, powershell, detectiescript, herstelscript, endpoint analytics, automatisering]
wp: [B1-K2-W2, P2-K1-W2]
related: [intune-configuration-profiles-compliance-policies, wsrv-intune-win32-app-packaging-uitrol, intune-apparaatbeheer-concept]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Standaard configuratieprofielen in Intune dwingen beleidsinstellingen af, maar kunnen niet elk operationeel probleem op een Windows-endpoint zelfstandig oplossen—denk aan een vastgelopen Windows-service, een vervuilde DNS-cache of een afwijkende registerinstelling van een bedrijfsapplicatie. Met **Remediations** (voorheen Proactive Remediations) in Microsoft Intune voer je periodiek een PowerShell-detectiescript uit en laat je alleen bij een afwijking automatisch een herstelscript draaien.

De werking draait om strikte exitcodes: geeft het detectiescript `exit 0` terug, dan is het apparaat compliant en gebeurt er niets. Geeft het detectiescript `exit 1` terug, dan start de Intune Management Extension direct het herstelscript en rapporteert de laatste regel van `Write-Output` terug naar het Intune-portaal voor centrale monitoring.

| Scripttype | Exitcode `0` | Exitcode `1` | Best practice voor uitvoer |
| --- | --- | --- | --- |
| Detectiescript | Compliant (geen actie nodig) | Afwijking gevonden (start herstelscript) | Schrijf 1 heldere statusregel via `Write-Output` |
| Herstelscript | Herstel geslaagd | Herstel mislukt (fout gemeld in Intune) | Gebruik `try/catch` en log de foutmelding |

Configureer bij nieuwe Remediations in Intune altijd **Run script in 64-bit PowerShell** op `Yes` wanneer je 64-bit registersleutels of systeemservices beheert, en test beide scripts eerst lokaal met een verhoogde PowerShell-sessie.

## Stappenplan

Maak eerst het detectiescript (`Detect-W32TimeService.ps1`) dat controleert of de Windows Time-service (`W32Time`) automatisch start en actief draait.

```powershell safe
# Detect-W32TimeService.ps1 (alleen-lezen controle)
try {
    $service = Get-Service -Name "W32Time" -ErrorAction Stop
    $startType = (Get-CimInstance -ClassName Win32_Service -Filter "Name='W32Time'").StartMode

    if ($service.Status -eq "Running" -and $startType -eq "Auto") {
        Write-Output "OK: W32Time draait en staat op Automatic."
        exit 0
    } else {
        Write-Output "Afwijking: Status=$($service.Status), StartMode=$startType"
        exit 1
    }
} catch {
    Write-Output "Fout tijdens detectie: $($_.Exception.Message)"
    exit 1
}
```

Schrijf daarna het bijbehorende herstelscript (`Remediate-W32TimeService.ps1`) dat de service op `Automatic` zet en opnieuw start wanneer detectie exitcode `1` retourneerde.

```powershell change admin
# Remediate-W32TimeService.ps1
try {
    Set-Service -Name "W32Time" -StartupType Automatic -ErrorAction Stop
    Start-Service -Name "W32Time" -ErrorAction Stop

    $service = Get-Service -Name "W32Time" -ErrorAction Stop
    if ($service.Status -eq "Running") {
        Write-Output "Hersteld: W32Time ingesteld op Automatic en gestart."
        exit 0
    } else {
        Write-Output "Herstel mislukt: W32Time heeft status $($service.Status)."
        exit 1
    }
} catch {
    Write-Output "Fout tijdens herstel: $($_.Exception.Message)"
    exit 1
}
```

Test beide scripts lokaal en controleer `$LASTEXITCODE` voordat je ze uploadt in Intune onder **Devices > Scripts and remediations > Remediations > Create**.

```powershell safe
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "C:\Scripts\Detect-W32TimeService.ps1"
Write-Output "Exitcode detectie: $LASTEXITCODE"
```

## Voorbeeld

Onderstaande uitvoer toont een lokale test op `WKS-TEST01` waarbij de service eerst gestopt was, waarna het herstelscript het probleem automatisch oplost en een tweede detectie `0` oplevert.

```text output
PS C:\> powershell.exe -NoProfile -ExecutionPolicy Bypass -File "C:\Scripts\Detect-W32TimeService.ps1"
Afwijking: Status=Stopped, StartMode=Manual
PS C:\> $LASTEXITCODE
1

PS C:\> powershell.exe -NoProfile -ExecutionPolicy Bypass -File "C:\Scripts\Remediate-W32TimeService.ps1"
Hersteld: W32Time ingesteld op Automatic en gestart.
PS C:\> $LASTEXITCODE
0

PS C:\> powershell.exe -NoProfile -ExecutionPolicy Bypass -File "C:\Scripts\Detect-W32TimeService.ps1"
OK: W32Time draait en staat op Automatic.
PS C:\> $LASTEXITCODE
0
```

## Veelvoorkomende fouten

- **Script draait in 32-bit PowerShell-host:** Standaard kiest Intune soms 32-bit PowerShell als de optie *Run script in 64-bit PowerShell* op `No` staat. Registerpaden onder `HKLM:\SOFTWARE` worden dan omgeleid naar `WOW6432Node`.
- **Geen expliciete `exit 0` of `exit 1`:** Zonder expliciete exitcode of bij een onafgevangen fout retourneert PowerShell mogelijk een onverwachte status, waardoor het herstelscript nooit start of onterecht elke cyclus draait.
- **Te veel uitvoerregels via `Write-Output`:** Intune toont in het overzicht slechts een beperkte stringlengte (maximaal 2048 tekens) van de uitvoer. Houd je statusmelding kort en bondig.
- **Ontbrekende licentie:** Intune Remediations vereist Windows Enterprise/Education E3 of E5 (of Microsoft 365 E3/E5 / F3).

## Controle achteraf

Controleer op een beheerd Windows-apparaat de lokale logbestanden van de Intune Management Extension voor de uitvoering van Health Scripts (Remediations).

```powershell safe
Get-Content -Path "C:\ProgramData\Microsoft\IntuneManagementExtension\Logs\HealthScripts.log" -Tail 35 |
    Select-String -Pattern "Remediation|Detection|ExitCode|PreRemediation"
```

Controleer daarna in het Intune Admin Center onder het tabblad **Device status** van de Remediation dat de kolommen **Pre-remediation detection output** en **Post-remediation detection output** de verwachte meldingen tonen en dat de status op **Without issues** staat.
---
id: wsrv-intune-laps-cloud-entra-beheer
title: Windows LAPS met opslag in Microsoft Entra ID configureren via Intune
category: windows-server
subcategory: Microsoft Intune
description: Configureer cloud-backed Windows LAPS zodat lokale beheerderswachtwoorden automatisch roteren en versleuteld worden opgeslagen in Microsoft Entra ID.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, PowerShell, Microsoft Intune, Microsoft Entra ID, Windows LAPS]
tags: [windows laps, intune, entra id, endpoint security, account protection, lokaal administratorwachtwoord, powershell, beveiliging]
wp: [B1-K2-W1, P2-K2-W1]
related: [windows-laps-cmdlets-beheer, entra-id-gebruikers-groepen-graph, intune-configuration-profiles-compliance-policies]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Statische of gedeelde lokale administratorwachtwoorden op Windows-werkstations vormen een groot risico voor laterale beweging (Pass-the-Hash) bij een beveiligingsincident. Met **Windows LAPS** en opslag in **Microsoft Entra ID** roteert elk Windows-apparaat automatisch het wachtwoord van een lokaal beheerdersaccount en slaat dit versleuteld op in de cloud, zonder dat er een on-premises domeincontroller nodig is.

De inrichting bestaat uit drie stappen: het inschakelen van Windows LAPS op tenantniveau in Microsoft Entra ID, het aanmaken van een **Account Protection**-beleid in Microsoft Intune Endpoint Security en het verifiëren van de lokale verwerking en Entra ID-opslag op het apparaat.

| Instelling in Intune LAPS-beleid | Aanbevolen waarde | Reden |
| --- | --- | --- |
| Backup Directory | Back up the password to Azure AD only | Cloud-native opslag in Microsoft Entra ID |
| Password Age Days | `30` | Regelmatige automatische rotatie |
| Administrator Account Name | Aangepaste naam (bijv. `LapsAdmin`) | Vermijdt standaard `Administrator`-naam |
| Password Complexity | Large + small letters + numbers + specials | Maximale entropie |
| Password Length | `16` tot `20` tekens | Voldoet aan moderne wachtwoordrichtlijnen |
| Post Authentication Actions | Reset password and logoff after 4 hours | Beperkt levensduur na gebruik door helpdesk |

Gebruik bij voorkeur een eigen lokaal beheerdersaccount (aangemaakt via een Intune Account Protection- of CSP-beleid) in plaats van het ingebouwde `Administrator`-account, en schakel het ingebouwde account uit.

## Stappenplan

Controleer eerst via Microsoft Graph PowerShell of Windows LAPS op tenantniveau in Microsoft Entra ID is ingeschakeld en activeer de instelling indien nodig.

```powershell safe
Import-Module Microsoft.Graph.Authentication
Connect-MgGraph -Scopes "Policy.ReadWrite.DeviceConfiguration", "DeviceLocalCredential.Read.All"

Invoke-MgGraphRequest -Method GET -Uri "https://graph.microsoft.com/v1.0/policies/deviceRegistrationPolicy" |
    Select-Object -ExpandProperty localAdminPassword
```

Als `isEnabled` op `False` staat, schakel je Entra ID LAPS in via het Entra Admin Center (**Identity > Devices > All devices > Device settings > Enable Microsoft Entra Local Administrator Password Solution (LAPS)**) of via Microsoft Graph.

```powershell change admin
$body = @{
    localAdminPassword = @{
        isEnabled = $true
    }
} | ConvertTo-Json

Invoke-MgGraphRequest -Method PATCH `
    -Uri "https://graph.microsoft.com/v1.0/policies/deviceRegistrationPolicy" `
    -Body $body -ContentType "application/json"
```

Maak daarna in het Intune Admin Center onder **Endpoint security > Account protection > Create Policy** een beleid aan voor **Windows 10 and later** met profiel **Local admin password solution (Windows LAPS)**, configureer de tabelwaarden hierboven en wijs het beleid toe aan de apparaatgroep.

Forceer op een testapparaat (dat Microsoft Entra Joined of Hybrid Joined is) een directe LAPS-beleidsverwerking met de ingebouwde `LAPS`-module.

```powershell change admin
Import-Module LAPS
Invoke-LapsPolicyProcessing
```

## Voorbeeld

Onderstaande uitvoer toont de controle van het toegepaste LAPS-beleid en het Entra ID-koppelingsstatusrapport op werkstation `WKS-ENTRA01`.

```text output
PS C:\> Get-LapsPolicy

BackupDirectory          : AzureAD
PasswordAgeDays          : 30
PasswordComplexity       : 4
PasswordLength           : 18
AdministratorAccountName : LapsAdmin
PostAuthActions          : ResetPasswordAndLogoff
PostAuthResetDelay       : 4

PS C:\> Get-WinEvent -LogName "Microsoft-Windows-LAPS/Operational" -MaxEvents 3 | Format-Table TimeCreated,Id,Message -Wrap

TimeCreated          Id Message
-----------          -- -------
09-12-2026 11:20:14  10004 LAPS policy processing succeeded.
09-12-2026 11:20:13  10018 LAPS successfully updated the password for account LapsAdmin in Azure Active Directory.
09-12-2026 11:20:11  10003 LAPS policy processing has started.
```

## Veelvoorkomende fouten

- **Event ID 10022 of 10025 (`LAPS is not enabled in Azure AD`):** Het Intune-profiel is wel uitgerold, maar de tenantbrede schakelaar in Microsoft Entra ID staat nog uit.
- **Lokaal account bestaat niet op het apparaat:** Als `AdministratorAccountName` verwijst naar `LapsAdmin`, maar dat account niet lokaal bestaat of is uitgeschakeld, mislukt de wachtwoordrotatie (Event ID 10014). Maak het account eerst aan via Intune.
- **Apparaat heeft geen geldige Entra ID-koppeling:** Controleer met `dsregcmd /status` of `AzureAdJoined : YES` aanwezig is. Zonder Entra-identiteit kan het apparaat geen wachtwoord naar Entra ID schrijven.
- **Beheerder kan wachtwoord niet inzien:** Voor het uitlezen van LAPS-wachtwoorden is minimaal de Entra-rol *Cloud Device Administrator*, *Intune Administrator* of een aangepaste rol met `microsoft.directory/deviceLocalCredentials/password/read` vereist.

## Controle achteraf

Verifieer op het werkstation het LAPS-eventlogboek en controleer via Microsoft Graph of er daadwerkelijk een versleutelde credential-invoer met recente rotatiestempel in Entra ID staat.

```powershell safe
Get-WinEvent -LogName "Microsoft-Windows-LAPS/Operational" -MaxEvents 5 |
    Select-Object TimeCreated, Id, LevelDisplayName, Message

# Alleen metadata opvragen (zonder het wachtwoord zelf te tonen)
Invoke-MgGraphRequest -Method GET -Uri "https://graph.microsoft.com/v1.0/directory/deviceLocalCredentials" |
    Select-Object -ExpandProperty value |
    Select-Object deviceName, lastBackupDateTime, refreshDateTime
```

Controleer dat Event ID `10018` aanwezig is en dat `lastBackupDateTime` overeenkomt met het moment van de laatste beleidsverwerking.
---
id: wsrv-m365-defender-quarantine-anti-phishing
title: Microsoft Defender for Office 365: quarantaine, Safe Links en Safe Attachments beheren
category: windows-server
subcategory: Microsoft 365 Beveiliging
description: Beheer quarantainebeleid, Safe Links, Safe Attachments en anti-phishinginstellingen in Microsoft Defender for Office 365 via Exchange Online PowerShell.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, Exchange Online, Microsoft Defender for Office 365]
tags: [defender for office 365, quarantaine, safe links, safe attachments, anti-phishing, e-mailbeveiliging, powershell, exchange online]
wp: [B1-K2-W2, P2-K2-W2]
related: [wsrv-exo-dkim-spf-dmarc-configureren, wsrv-exo-message-trace-mailflow-diagnose, wsrv-m365-purview-audit-log-onderzoek]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Phishing, kwaadaardige bijlagen en gemanipuleerde URL's vormen de belangrijkste aanvalsvector richting bedrijfsnetwerken. Met **Microsoft Defender for Office 365** bescherm je gebruikers proactief door bijlagen in een sandbox te testen (**Safe Attachments**), klikken op URL's real-time te controleren (**Safe Links**) en verdachte berichten gecontroleerd af te schermen via een strak **Quarantine Policy**.

Voor systeembeheerders biedt PowerShell het voordeel dat beleidsinstellingen uniform, herhaalbaar en auditeerbaar worden toegepast. Bovendien handel je quarantainemeldingen snel en veilig af zonder dat gebruikers zelf risicovolle phishing- of malwareberichten kunnen vrijgeven.

| Beschermingslaag | Belangrijkste cmdlets | Beveiligingsdoel |
| --- | --- | --- |
| Quarantine Policy | `New-QuarantinePolicy`, `Get-QuarantineMessage`, `Release-QuarantineMessage` | Bepaalt of gebruikers zelf mogen vrijgeven of alleen beheerders |
| Safe Links | `New-SafeLinksPolicy`, `New-SafeLinksRule` | Time-of-click URL-controle in e-mail, Teams en Office-apps |
| Safe Attachments | `New-SafeAttachmentPolicy`, `New-SafeAttachmentRule` | Sandbox-analyse van bijlagen vóór aflevering (`DynamicDelivery` of `Block`) |
| Anti-Phishing | `Get-AntiPhishPolicy`, `Set-AntiPhishPolicy` | Bescherming tegen imitatie van directie, eigen domeinen en mailbox intelligence |

Houd voor hoog-risicocategorieën zoals malware en high-confidence phishing altijd een `AdminOnlyAccessPolicy` aan, zodat eindgebruikers deze berichten nooit zelfstandig uit quarantaine kunnen halen.

## Stappenplan

Verbind met Exchange Online en controleer eerst de huidige quarantaine-, Safe Links- en Safe Attachments-beleidsregels.

```powershell safe
Import-Module ExchangeOnlineManagement
Connect-ExchangeOnline -UserPrincipalName "admin@contoso.nl"

Get-QuarantinePolicy | Select-Object Name, EndUserQuarantinePermissionsValue, ESNEnabled
Get-SafeLinksPolicy | Select-Object Name, EnableSafeLinksForEmail, EnableSafeLinksForTeams, TrackClicks
Get-SafeAttachmentPolicy | Select-Object Name, Enable, Action, QuarantineTag
```

Maak een streng quarantainebeleid aan waarbij gebruikers wel een melding ontvangen maar vrijgave alleen via een verzoek aan de beheerder verloopt, en richt een Safe Attachments- en Safe Links-beleid in voor het domein `contoso.nl`.

```powershell change admin
# Quarantainebeleid met vrijgaveverzoek (geen directe vrijgave door gebruiker)
New-QuarantinePolicy -Name "Contoso-RequestRelease" `
    -EndUserQuarantinePermissionsValue 23 `
    -ESNEnabled $true

# Safe Attachments met Dynamic Delivery
New-SafeAttachmentPolicy -Name "Contoso-SafeAttachments" `
    -Enable $true `
    -Action DynamicDelivery `
    -QuarantineTag "AdminOnlyAccessPolicy"

New-SafeAttachmentRule -Name "Contoso-SafeAttachments-Rule" `
    -SafeAttachmentPolicy "Contoso-SafeAttachments" `
    -RecipientDomainIs "contoso.nl" `
    -Enabled $true

# Safe Links voor e-mail en Teams
New-SafeLinksPolicy -Name "Contoso-SafeLinks" `
    -EnableSafeLinksForEmail $true `
    -EnableSafeLinksForTeams $true `
    -EnableSafeLinksForOffice $true `
    -TrackClicks $true `
    -AllowClickThrough $false `
    -ScanUrls $true

New-SafeLinksRule -Name "Contoso-SafeLinks-Rule" `
    -SafeLinksPolicy "Contoso-SafeLinks" `
    -RecipientDomainIs "contoso.nl" `
    -Enabled $true
```

Inspecteer berichten in quarantaine en geef uitsluitend na verificatie een legitiem bericht (false positive) vrij.

```powershell safe
Get-QuarantineMessage -StartReceivedDate (Get-Date).AddDays(-2) -EndReceivedDate (Get-Date) |
    Select-Object ReceivedTime, SenderAddress, RecipientAddress, Subject, QuarantineTypes, Identity |
    Format-Table -AutoSize
```

```powershell change admin
Release-QuarantineMessage -Identity "b71c4a90-2d11-4f88-902a-08dd12345678\a1b2c3d4" `
    -ReleaseToAll `
    -ReportFalsePositive
```

## Voorbeeld

Onderstaande uitvoer toont de controle van het nieuwe Safe Links-beleid en een quarantaineoverzicht op een beheerstation.

```text output
PS C:\> Get-SafeLinksPolicy -Identity "Contoso-SafeLinks" | Format-List Name,EnableSafeLinksForEmail,EnableSafeLinksForTeams,AllowClickThrough,ScanUrls

Name                    : Contoso-SafeLinks
EnableSafeLinksForEmail : True
EnableSafeLinksForTeams : True
AllowClickThrough       : False
ScanUrls                : True

PS C:\> Get-QuarantineMessage -StartReceivedDate (Get-Date).AddDays(-1) | Format-Table ReceivedTime,SenderAddress,QuarantineTypes,Subject -AutoSize

ReceivedTime        SenderAddress          QuarantineTypes Subject
------------        -------------          --------------- -------
09-12-2026 09:44:10 alert@fake-payroll.tld Phish           Urgent: salarisstrook controleren
09-12-2026 10:15:02 info@partnerbedrijf.nl Bulk            Nieuwsbrief december 2026
```

## Veelvoorkomende fouten

- **Beleid aangemaakt maar niet gekoppeld aan een regel:** Zowel `New-SafeLinksPolicy` als `New-SafeAttachmentPolicy` doet niets totdat een bijbehorende `Rule` (`New-SafeLinksRule` / `New-SafeAttachmentRule`) het beleid koppelt aan gebruikers, groepen of domeinen.
- **Preset Security Policies overschrijven eigen regels:** Wanneer Microsofts *Standard* of *Strict* Preset Security Policies actief zijn, hebben deze altijd hogere prioriteit dan aangepaste beleidsregels.
- **Gebruikers mogen zelf phishing vrijgeven:** Controleer de bitmask van `EndUserQuarantinePermissionsValue`; gebruik geen beleid met directe vrijgave voor `HighConfPhish` of `Malware`.
- **Vertraging bij bijlagen door `Block` in plaats van `DynamicDelivery`:** Bij `DynamicDelivery` ontvangt de gebruiker de e-mailtekst direct terwijl de bijlage nog wordt gescand, wat klachten over trage mailflow voorkomt.

## Controle achteraf

Controleer dat de aangemaakte beleidsregels actief zijn, de juiste prioriteit hebben en correct aan het domein zijn gekoppeld.

```powershell safe
Get-SafeLinksRule | Select-Object Name, State, Priority, SafeLinksPolicy, RecipientDomainIs
Get-SafeAttachmentRule | Select-Object Name, State, Priority, SafeAttachmentPolicy, RecipientDomainIs
Get-AntiPhishPolicy | Select-Object Name, Enabled, EnableMailboxIntelligenceProtection, EnableSpoofIntelligence
```

Verifieer dat `State` op `Enabled` staat en test met een onschadelijke test-URL of een interne testmail of Safe Links en quarantainemeldingen zoals verwacht functioneren.
---
id: wsrv-m365-purview-audit-log-onderzoek
title: Microsoft Purview Unified Audit Log doorzoeken bij incidenten
category: windows-server
subcategory: Microsoft 365 Beveiliging
description: Doorzoek het Microsoft Purview Unified Audit Log met PowerShell om verdachte aanmeldingen, mailboxregels, machtigingswijzigingen en gegevenslekken te onderzoeken.
kind: troubleshooting
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, PowerShell, Microsoft Purview, Exchange Online]
tags: [microsoft purview, unified audit log, search-unifiedauditlog, incident response, forensics, compliance, exchange online, powershell]
wp: [B1-K2-W2, P2-K2-W2]
related: [wsrv-exo-retention-policies-litigation-hold, wsrv-m365-defender-quarantine-anti-phishing, wsrv-exo-message-trace-mailflow-diagnose, entra-id-gebruikers-groepen-graph]
status: practice
errorcodes: []
source: Microsoft Learn Windows Server Documentatie | https://learn.microsoft.com/en-us/windows-server/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij een vermoeden van een gecompromitteerd Microsoft 365-account, ongeautoriseerde doorstuurregels of onverwachte rechtenwijzigingen in Exchange Online, SharePoint of Entra ID is het **Microsoft Purview Unified Audit Log** je primaire forensische bron. Alle beheer- en gebruikersacties worden centraal gelogd (standaard 180 dagen voor Audit Standard en tot 1 jaar of langer bij Audit Premium).

Hoewel het Microsoft Purview-portaal een zoekinterface biedt, is `Search-UnifiedAuditLog` in Exchange Online PowerShell veel krachtiger voor diepgaand incidentonderzoek. Je kunt de JSON-payload in het veld `AuditData` direct parsen, filteren op verdachte operaties zoals `New-InboxRule` of `Add-MailboxPermission`, en resultaten gestructureerd exporteren naar CSV voor rapportage.

| Operatie (`Operations`) | Risico / Incidenttype | Wat controleer je in `AuditData` |
| --- | --- | --- |
| `New-InboxRule`, `Set-InboxRule` | Business Email Compromise (BEC) | Verborgen doorstuur- of verwijderregels (`MoveToFolder`, `ForwardTo`) |
| `Add-MailboxPermission`, `Add-RecipientPermission` | Ongeoorloofde toegang | Wie kreeg `FullAccess` of `SendAs` en door wie toegekend |
| `MailItemsAccessed` | Gegevensdiefstal uit mailbox | IP-adres, ClientInfoString en aantal gelezen berichten (Audit Premium) |
| `FileDownloaded`, `AnonymousLinkCreated` | Datalek in SharePoint / OneDrive | Bestandspad, gebruiker en extern IP-adres |

Controleer bij het overnemen van een tenant altijd eerst of Unified Audit Logging daadwerkelijk is ingeschakeld; zonder ingeschakelde logging zijn historische gebeurtenissen niet met terugwerkende kracht op te halen.

## Stappenplan

Verbind met Exchange Online en controleer eerst of Unified Audit Log Ingestion actief is op de tenant.

```powershell safe
Import-Module ExchangeOnlineManagement
Connect-ExchangeOnline -UserPrincipalName "admin@contoso.nl"

Get-AdminAuditLogConfig | Select-Object UnifiedAuditLogIngestionEnabled
```

Staat de instelling onverhoopt op `False`, schakel deze dan direct in (het duurt tot 60 minuten voordat nieuwe gebeurtenissen zichtbaar worden).

```powershell change admin
Set-AdminAuditLogConfig -UnifiedAuditLogIngestionEnabled $true
```

Doorzoek daarna het Unified Audit Log voor een verdacht gebruikersaccount op risicovolle e-mailoperaties van de afgelopen 14 dagen, parse de JSON-details uit `AuditData` en exporteer een leesbaar overzicht naar CSV.

```powershell safe
$start = (Get-Date).AddDays(-14).ToUniversalTime()
$einde = (Get-Date).ToUniversalTime()

$resultaten = Search-UnifiedAuditLog -StartDate $start -EndDate $einde `
    -UserIds "j.devries@contoso.nl" `
    -Operations "New-InboxRule","Set-InboxRule","Set-Mailbox","Add-MailboxPermission" `
    -ResultSize 5000

$rapport = foreach ($regel in $resultaten) {
    $data = $regel.AuditData | ConvertFrom-Json
    [PSCustomObject]@{
        TijdUTC    = $regel.CreationDate
        Gebruiker  = $regel.UserIds
        Operatie   = $regel.Operations
        ClientIP   = $data.ClientIP
        ObjectId   = $data.ObjectId
        Parameters = ($data.Parameters | ForEach-Object { "$($_.Name)=$($_.Value)" }) -join "; "
    }
}

$rapport | Sort-Object TijdUTC -Descending | Format-Table TijdUTC, Operatie, ClientIP, Parameters -Wrap
$rapport | Export-Csv -Path "C:\Incidenten\Audit-jdevries.csv" -NoTypeInformation -Encoding UTF8
```

Gebruik bij zeer grote zoekresultaten (meer dan 5000 records) altijd `-SessionId` in combinatie met `-SessionCommand ReturnLargeSet` in een lus, zodat er geen gebeurtenissen worden overgeslagen.

## Voorbeeld

Onderstaande uitvoer toont een typische BEC-bevinding waarbij een aanvaller vanaf een onbekend buitenlands IP-adres een verborgen inboxregel aanmaakte die factuurmails direct naar de map `RSS Feeds` verplaatst.

```text output
TijdUTC             Operatie      ClientIP       Parameters
-------             --------      --------       ----------
09-12-2026 02:14:09 New-InboxRule 198.51.100.77  Name=.; SubjectContainsWords=Factuur; MoveToFolder=RSS Feeds; MarkAsRead=True
09-12-2026 02:12:41 Set-Mailbox   198.51.100.77  Identity=j.devries@contoso.nl; ForwardingSmtpAddress=smtp:backup@extern-demo.tld
```

## Veelvoorkomende fouten

- **Resultaten afgekapt op 100 of 5000 regels:** Zonder `-ResultSize 5000` retourneert `Search-UnifiedAuditLog` standaard slechts 100 resultaten. Voor grotere sets is paginering met `-SessionId` en `-SessionCommand ReturnLargeSet` verplicht.
- **Onvoldoende beheerdersrechten:** Het uitvoeren van `Search-UnifiedAuditLog` vereist minimaal de rol *View-Only Audit Logs* of *Audit Logs* in Exchange Online / Microsoft Purview.
- **Verkeerde interpretatie van tijdzones:** Alle tijdstempels in `CreationDate` en `AuditData` staan in UTC. Vergelijk ze altijd op UTC-basis met Entra ID Sign-in logs en firewall-logs.
- **Zoeken naar `MailItemsAccessed` zonder Audit Premium:** Gedetailleerde mailboxleestoegang (`MailItemsAccessed`) is alleen beschikbaar bij gebruikers met een Microsoft 365 E5- of Microsoft Purview Audit (Premium)-licentie.

## Controle achteraf

Verifieer na het onderzoek of het geëxporteerde CSV-rapport compleet is en controleer bij gevonden kwaadaardige mailboxregels direct de actieve regels op de betrokken mailbox.

```powershell safe
Get-Item -Path "C:\Incidenten\Audit-jdevries.csv" | Select-Object Name, Length, LastWriteTime

Get-InboxRule -Mailbox "j.devries@contoso.nl" -IncludeHidden |
    Select-Object Name, Enabled, Description, ForwardTo, MoveToFolder

Get-Mailbox -Identity "j.devries@contoso.nl" |
    Select-Object UserPrincipalName, ForwardingAddress, ForwardingSmtpAddress, DeliverToMailboxAndForward
```

Bevestig na herstelmaatregelen (sessies intrekken, wachtwoord en MFA resetten, verdachte regels verwijderen) dat `ForwardingSmtpAddress` leeg is en dat er geen onbekende verborgen inboxregels meer actief zijn.
