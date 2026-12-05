---
id: windows-security-event-ids-4624-4625
title: Windows Security Event IDs: 4624, 4625 en veelgebruikte aanmeldlogs
category: security
subcategory: Logging en monitoring
description: Belangrijke Windows Security Event IDs herkennen en opvragen, met focus op 4624 (geslaagde aanmelding), 4625 (mislukte aanmelding), logon-types, statuscodes en accountvergrendelingen.
kind: reference
platform: Windows 10/11, Windows Server 2019/2022
difficulty: gemiddeld
tech: [Windows, Event Viewer, PowerShell, Active Directory]
tags: [event id, 4624, 4625, 4634, 4648, 4672, 4740, 4771, security log, aanmeldlog, logon type, failed logon, brute force, password spray, auditpol, Get-WinEvent, event viewer, windows logging, substatus, account lockout]
wp: [B1-K2-W1, B1-K3-W1, B1-K3-W2]
related: [event-viewer-get-winevent-wevtutil, logbeheer-siem-concept, gecompromitteerd-account-afhandelen, verdachte-processen-netwerkverbindingen, logs-verzamelen-interpreteren]
rights: Lid van de lokale groep Administrators of Event Log Readers
status: official
errorcodes: [4624, 4625, 4634, 4648, 4672, 4740, 4771, 4776, 0xC000006A, 0xC0000064, 0xC0000234]
source: Microsoft Learn - Audit Logon (4624, 4625) | https://learn.microsoft.com/en-us/windows/security/threat-protection/auditing/event-4624 | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - Event 4625 An account failed to log on | https://learn.microsoft.com/en-us/windows/security/threat-protection/auditing/event-4625 | official | niet live gecontroleerd (2026-12)
---
## Doel

Het Windows Security-logboek legt vast wie zich wanneer, vanaf welk apparaat en op welke manier aanmeldt. Bij incidenten zoals brute-force-aanvallen, password spraying, ongeautoriseerde RDP-sessies of geblokkeerde accounts zijn vooral Event ID **4624** (geslaagde aanmelding) en **4625** (mislukte aanmelding) je belangrijkste startpunten.

## Overzicht van veelgebruikte Security Event IDs

| Event ID | Betekenis | Waar let je op? |
| --- | --- | --- |
| `4624` | Account succesvol aangemeld | Logon Type, bron-IP, accountnaam, tijdstip (buiten werktijd?) |
| `4625` | Aanmelding mislukt | Aantal pogingen, SubStatus-code, bron-IP, werkstationnaam |
| `4634` | Account afgemeld | Duur van de sessie koppelen aan de bijbehorende `Logon ID` |
| `4648` | Aanmelding met expliciete inloggegevens (`runas`, opgeslagen wachtwoord) | Mogelijk lateral movement als een standaardgebruiker ineens een ander account gebruikt |
| `4672` | Speciale privileges toegewezen aan nieuwe aanmelding | Geeft aan dat een beheeraccount (zoals Administrator) zich aanmeldt |
| `4720` | Nieuw gebruikersaccount aangemaakt | Onverwachte accounts (persistentie door aanvaller) |
| `4728` / `4732` | Lid toegevoegd aan globale / lokale beveiligingsgroep | Toevoeging aan `Domain Admins` of lokale `Administrators` |
| `4740` | Gebruikersaccount vergrendeld (lockout) | `Caller Computer Name` wijst aan welk apparaat de foutieve pogingen doet |
| `4771` | Kerberos pre-authentication mislukt (op domeincontroller) | Fout wachtwoord of password spraying op AD-niveau |

## Logon Types bij 4624 en 4625

Het veld **Logon Type** vertelt *hoe* de aanmelding plaatsvond. Dit maakt het verschil tussen een gebruiker achter het toetsenbord, een netwerkshare of een RDP-sessie.

| Logon Type | Naam | Praktijkbetekenis |
| --- | --- | --- |
| `2` | Interactive | Lokaal aangemeld aan toetsenbord en scherm (of VM-console) |
| `3` | Network | Toegang tot netwerkshare (SMB), IIS of netwerkauthenticatie zonder grafische sessie |
| `4` | Batch | Geplande taak (Scheduled Task) |
| `5` | Service | Windows-service die start onder een serviceaccount |
| `7` | Unlock | Werkstation ontgrendeld na schermvergrendeling |
| `8` | NetworkCleartext | Netwerkaanmelding met wachtwoord in leesbare tekst (bijv. Basic Auth) |
| `9` | NewCredentials | `runas /netonly` (ander account gebruikt voor uitgaande netwerkverbindingen) |
| `10` | RemoteInteractive | Remote Desktop (RDP) of Terminal Services |
| `11` | CachedInteractive | Aanmelding met opgeslagen (cached) domeingegevens zonder contact met een DC |

## Veelvoorkomende SubStatus-codes bij 4625

Bij Event ID `4625` staan de velden `Status` en `SubStatus`. De `SubStatus` geeft de exacte reden van de weigering.

| SubStatus | Betekenis |
| --- | --- |
| `0xC000006A` | Gebruikersnaam bestaat, maar het wachtwoord is fout |
| `0xC0000064` | Gebruikersnaam bestaat niet (vaak zichtbaar bij brute-force met woordenlijst) |
| `0xC0000234` | Account is momenteel vergrendeld (locked out) |
| `0xC0000072` | Account is uitgeschakeld (disabled) |
| `0xC0000071` | Wachtwoord is verlopen |
| `0xC000006F` | Aanmelding buiten toegestane aanmeldtijden |
| `0xC0000070` | Aanmelding niet toegestaan vanaf dit werkstation |

## Commando's

Controleer eerst of aanmeldauditing wel actief is op het systeem.

```cmd safe admin
auditpol /get /subcategory:"Logon"
```

Laatste 20 mislukte aanmeldingen (Event ID 4625) van de afgelopen 24 uur overzichtelijk tonen met PowerShell.

```powershell safe admin
$start = (Get-Date).AddHours(-24)
Get-WinEvent -FilterHashtable @{
    LogName   = 'Security'
    Id        = 4625
    StartTime = $start
} -MaxEvents 20 | ForEach-Object {
    [PSCustomObject]@{
        Tijd       = $_.TimeCreated
        Gebruiker  = $_.Properties[5].Value
        LogonType  = $_.Properties[10].Value
        SubStatus  = ('0x{0:X}' -f $_.Properties[9].Value)
        BronIP     = $_.Properties[19].Value
        Werkstation = $_.Properties[13].Value
    }
} | Format-Table -AutoSize
```

> [!LET OP] De indexnummers van `Properties[...]` horen bij het standaard XML-schema van Event ID `4625` in Windows. Controleer bij twijfel altijd de volledige XML van een event met `$event.ToXml()`.

Geslaagde RDP-aanmeldingen (Event ID `4624` met Logon Type `10`) van de afgelopen 7 dagen opvragen via XPath.

```powershell safe admin
$xpath = "*[System[(EventID=4624) and TimeCreated[timediff(@SystemTime) <= 604800000]] and EventData[Data[@Name='LogonType']='10']]"
Get-WinEvent -LogName Security -FilterXPath $xpath | ForEach-Object {
    $xml = [xml]$_.ToXml()
    $data = @{}
    $xml.Event.EventData.Data | ForEach-Object { $data[$_.Name] = $_.'#text' }
    [PSCustomObject]@{
        Tijd      = $_.TimeCreated
        Gebruiker = $data['TargetUserName']
        Domein    = $data['TargetDomainName']
        BronIP    = $data['IpAddress']
    }
} | Format-Table -AutoSize
```

Top-bronnen van mislukte aanmeldingen tellen om brute-force of password spraying snel te herkennen.

```powershell safe admin
Get-WinEvent -FilterHashtable @{
    LogName   = 'Security'
    Id        = 4625
    StartTime = (Get-Date).AddHours(-24)
} | ForEach-Object {
    $xml = [xml]$_.ToXml()
    ($xml.Event.EventData.Data | Where-Object Name -eq 'IpAddress').'#text'
} | Group-Object | Sort-Object Count -Descending | Select-Object -First 10 Count, Name
```

Accountvergrendelingen (Event ID `4740`) opvragen op een domeincontroller (PDC Emulator).

```powershell safe admin
Get-WinEvent -FilterHashtable @{
    LogName   = 'Security'
    Id        = 4740
    StartTime = (Get-Date).AddHours(-24)
} | ForEach-Object {
    [PSCustomObject]@{
        Tijd        = $_.TimeCreated
        Gebruiker   = $_.Properties[0].Value
        BronMachine = $_.Properties[1].Value
    }
} | Format-Table -AutoSize
```

## Voorbeelduitvoer

Voorbeelduitvoer van het overzicht met mislukte aanmeldingen (fictieve gegevens):

```text output
Tijd                Gebruiker  LogonType SubStatus  BronIP        Werkstation
----                ---------  --------- ---------  ------        -----------
01-12-2026 09:14:22 j.jansen          10 0xC000006A 198.51.100.42 WKS-EXTERN
01-12-2026 09:14:19 j.jansen          10 0xC000006A 198.51.100.42 WKS-EXTERN
01-12-2026 09:14:15 admin             10 0xC0000064 198.51.100.42 WKS-EXTERN
01-12-2026 08:42:03 svc-backup         3 0xC000006A 10.10.20.15   SRV-BKP01
```

In dit voorbeeld zie je direct twee verschillende patronen: vanaf extern IP `198.51.100.42` worden meerdere gebruikersnamen over RDP (Logon Type `10`) geprobeerd (verdacht), terwijl `SRV-BKP01` waarschijnlijk een verouderd wachtwoord heeft voor `svc-backup`.

## Veelvoorkomende fouten

- **Op de verkeerde machine zoeken.** Een mislukte domeinaanmelding via Kerberos staat vaak als `4771` op de domeincontroller en niet altijd met een duidelijk bron-IP op de fileserver. Controleer zowel het doelsysteem als de domeincontroller (en voor `4740` de PDC Emulator).
- **Vergeten dat het Security-logboek overschreven wordt.** Standaard is het Security-logboek relatief klein (vaak 20 MB op werkstations). Bij een brute-force-aanval zijn oude events binnen uren verdwenen als logs niet centraal worden opgeslagen.
- **Alleen naar 4625 kijken.** Een reeks `4625`-events gevolgd door één `4624` vanaf hetzelfde IP-adres is het gevaarlijkste signaal: de aanval is dan geslaagd.
- **Geen adminrechten gebruiken.** Zonder verhoogde rechten (of lidmaatschap van `Event Log Readers`) geeft `Get-WinEvent -LogName Security` een toegangsweigering.

## Controle achteraf

1. Verifieer dat `auditpol /get /subcategory:"Logon"` zowel `Success` als `Failure` weergeeft op kritieke servers.
2. Controleer bij een reeks `4625`-events altijd of er daarna een `4624` voor hetzelfde account of vanaf hetzelfde IP-adres heeft plaatsgevonden.
3. Stel bij een geslaagde verdachte aanmelding de logboeken veilig voordat je het account afhandelt.

***

---
id: malware-ransomware-incident-procedure
title: Malware- en ransomware-incident: stapsgewijze responsprocedure
category: security
subcategory: Incidentrespons
description: Praktische stap-voor-stap procedure voor het herkennen, isoleren, onderzoeken en herstellen van een systeem of netwerk na een malware- of ransomware-besmetting.
kind: procedure
platform: Windows 10/11, Windows Server 2019/2022, Linux
difficulty: gevorderd
tech: [Incident Response, Windows, PowerShell, Netwerk, Back-up]
tags: [malware, ransomware, incident response, isolatie, containment, versleuteling, encryption, ransom note, defender, edr, herstel, recovery, lateral movement, smb, uitbraak, besmetting]
wp: [B1-K3-W1, B1-K3-W2, P2-K2-W2]
related: [incidentrespons-fasen, bewijs-veiligstellen-forensisch, back-ups-beschermen-tegen-ransomware, verdachte-processen-netwerkverbindingen, gecompromitteerd-account-afhandelen, phishingincident-procedure]
rights: Lokale beheerrechten, netwerkbeheer- en/of AD-rechten afhankelijk van de stap
status: general
errorcodes: []
source: NCSC - Stappenplan voor ransomware | https://www.ncsc.nl/onderwerpen/ransomware | official | niet live gecontroleerd (2026-12)
source: NIST SP 800-61 Rev. 2 - Computer Security Incident Handling Guide | https://csrc.nist.gov/publications/detail/sp/800-61/rev-2/final | official | niet live gecontroleerd (2026-12)
---
## Doel

Bij een malware- of ransomware-uitbraak telt elke minuut. Een verkeerde eerste reactie kan verspreiding naar netwerkshares en domeincontrollers versnellen of belangrijk bewijs vernietigen. Deze procedure biedt een vaste volgorde met duidelijke beslismomenten, van eerste melding tot gecontroleerd herstel.

## Stap 1: Herkennen en eerste triage

Typische signalen van een besmetting:

- Bestanden op het werkstation of op netwerkshares krijgen ineens een vreemde extensie (bijv. `.locked`, `.enc`) en zijn niet meer te openen.
- Er verschijnen losgeldbriefjes (`README.txt`, `HOW_TO_DECRYPT.html`) in mappen.
- Windows Defender of de EDR-oplossing meldt kwaadaardige processen, uitgeschakelde beveiliging of verdachte PowerShell-activiteit.
- Ongewoon hoog schijf- of netwerkverkeer richting SMB-shares (poort 445).

Noteer direct: tijdstip van melding, naam van de gebruiker, hostnaam, IP-adres en welke shares of systemen zijn geraakt.

## Stap 2: Direct isoleren (Containment)

Het eerste doel is **verspreiding stoppen** zonder onnodig bewijs te wissen.

**Beslismoment — netwerk loskoppelen of systeem uitzetten?**

- **Standaard (aanbevolen):** Koppel het systeem direct los van het netwerk, maar laat het **aan** staan. Zo stopt de verspreiding over het netwerk, terwijl gegevens in het werkgeheugen (RAM) beschikbaar blijven voor onderzoek.
- **Alleen als lokale versleuteling actief bezig is** en forensisch geheugenonderzoek geen prioriteit heeft: zet het systeem hard uit om verdere versleuteling van lokale bestanden te stoppen.

Manieren om direct te isoleren:

1. Trek de netwerkkabel uit het werkstation en schakel wifi uit (vliegtuigmodus).
2. Bij een server of op afstand: schakel de switchpoort uit (`shutdown` op de switch) of isoleer de host via de EDR-console of hypervisor (netwerkadapter loskoppelen in Hyper-V / vSphere).
3. Lokaal op een Windows-machine zonder fysieke toegang tot de kabel kun je alle actieve netwerkadapters uitschakelen:

```powershell danger admin
Get-NetAdapter | Where-Object Status -eq 'Up' | Disable-NetAdapter -Confirm:$false
```

> [!GEVAAR] Voer `Disable-NetAdapter` nooit uit op een server waarop je alleen via RDP of SSH werkt, tenzij je consoletoegang hebt (iLO, iDRAC of hypervisor-console). Je sluit jezelf anders volledig buiten.

## Stap 3: Scope bepalen en verdere verspreiding blokkeren

Terwijl de besmette machine geïsoleerd is, controleer je of de aanval breder is:

1. **Controleer andere systemen en shares:** zie je gewijzigde bestanden of ransom notes op fileservers? Controleer op de fileserver welke sessies en open bestanden actief zijn.
2. **Controleer gebruikers- en beheeraccounts:** schakel het account van de getroffen gebruiker tijdelijk uit als er aanwijzingen zijn voor accountmisbruik.
3. **Bescherm back-ups direct:** controleer of de back-upserver en offsite/immutable back-ups onaangetast zijn. Koppel eventuele online back-updoelen los als ze bereikbaar zijn vanuit het besmette segment.
4. **Blokkeer zo nodig netwerkverkeer:** blokkeer tijdelijk SMB (TCP 445) of RDP (TCP 3389) tussen werkstations onderling via firewall of VLAN-ACL's als laterale verspreiding wordt vermoed.

Actieve SMB-sessies en open bestanden bekijken op een Windows-fileserver (alleen lezen):

```powershell safe admin
Get-SmbSession | Select-Object ClientComputerName, ClientUserName, NumOpens
Get-SmbOpenFile | Select-Object ClientComputerName, ClientUserName, Path | Select-Object -First 30
```

Status en recente detecties van Microsoft Defender opvragen op een verdachte machine:

```powershell safe admin
Get-MpComputerStatus | Select-Object RealTimeProtectionEnabled, AntivirusEnabled, AntivirusSignatureLastUpdated
Get-MpThreatDetection | Select-Object InitialDetectionTime, ThreatID, Resources | Sort-Object InitialDetectionTime -Descending | Select-Object -First 10
```

## Stap 4: Bewijs veiligstellen en escaleren

- Verzamel vóór het herinstalleren de belangrijkste gegevens: tijdslijn, naam van de malware/extensie, ransom note, Security-logs (`4624`, `4625`, `4688`), en eventuele verdachte bestanden (zie het artikel over forensisch bewijs veiligstellen).
- **Meld het incident intern** bij de security officer, leidinggevende of FG (Functionaris Gegevensbescherming). Bij een datalek (bijvoorbeeld exfiltratie van persoonsgegevens) geldt in Nederland een meldplicht bij de Autoriteit Persoonsgegevens binnen 72 uur.
- Betaal **geen** losgeld zonder directiebesluit en juridisch/specialistisch advies; betaling geeft geen garantie op herstel en financiert verdere aanvallen.

## Stap 5: Uitroeien (Eradication) en schoon herstel (Recovery)

**Beslismoment — opschonen of opnieuw installeren?**

- Bij ransomware of onbekende malware met systeemrechten is **altijd opnieuw installeren vanaf een schoon image** de veiligste keuze. Een antivirusscan alleen biedt geen zekerheid dat backdoors of geplande taken weg zijn.
- Controleer ook of er persistentie in Active Directory is achtergelaten (nieuwe accounts, aangepaste GPO's, verdachte scheduled tasks).

Herstelstappen in volgorde:

1. **Verhelp eerst de oorzaak (root cause):** dicht het lek waardoor de aanvaller binnenkwam (bijv. ongepatchte VPN/RDP, gelekte inloggegevens, gecompromitteerde macro/phishing).
2. **Reset wachtwoorden:** wijzig wachtwoorden van getroffen gebruikers, lokale beheerders en — bij vermoeden van domeincompromittering — alle beheeraccounts en tweemaal het `KRBTGT`-account (met tussenpoos).
3. **Installeer getroffen systemen schoon opnieuw** (OS + laatste patches + geüpdatete AV/EDR).
4. **Herstel data uit een geverifieerde, schone back-up** van vóór het eerste besmettingsmoment (patiënt nul). Test herstelde bestanden eerst in een geïsoleerde omgeving op malware.
5. **Koppel gefaseerd weer aan het netwerk** en monitor extra scherp op nieuwe meldingen.

## Voorbeelduitvoer

Voorbeelduitvoer van `Get-SmbSession` tijdens een triage op een fileserver (fictieve gegevens):

```text output
ClientComputerName ClientUserName    NumOpens
------------------ --------------    --------
10.10.30.42        CONTOSO\m.bakker       412
10.10.30.18        CONTOSO\l.deboer         3
10.10.30.25        CONTOSO\p.visser         1
```

Het extreem hoge aantal open bestanden (`412`) vanaf `10.10.30.42` is een sterk signaal dat dit werkstation op dat moment bestanden op de share aan het lezen of versleutelen is.

## Veelvoorkomende fouten

- **Te vroeg weer verbinden met het netwerk.** Een systeem opnieuw aansluiten voordat de oorzaak is opgelost of zonder schone herinstallatie leidt vaak direct tot herbesmetting.
- **Back-up terugzetten over een nog actief besmet netwerk.** De nieuwe, schone data wordt direct opnieuw versleuteld als een ander besmet werkstation nog toegang heeft tot de share.
- **Geen aandacht voor data-exfiltratie.** Moderne ransomware versleutelt niet alleen, maar steelt vaak eerst gevoelige gegevens (double extortion). Onderzoek altijd of er grote hoeveelheden uitgaand verkeer zijn geweest.
- **Geen logboek bijhouden.** Zonder tijdslijn van uitgevoerde acties is het achteraf lastig te bepalen wat er is veranderd en wat een melding waard is.

## Controle achteraf

1. Alle herstelde systemen draaien met actuele beveiligingsupdates en werkende AV/EDR.
2. Getroffen shares en back-ups zijn gecontroleerd op achtergebleven ransom notes of verdachte uitvoerbare bestanden.
3. Wachtwoorden en sessietokens van betrokken accounts zijn vernieuwd.
4. Er is een korte evaluatie (lessons learned) geschreven met verbeterpunten voor preventie, detectie en back-ups.

***

---
id: bewijs-veiligstellen-forensisch
title: Digitaal bewijs veiligstellen: forensische basisprincipes en order of volatility
category: security
subcategory: Forensisch onderzoek
description: Hoe je tijdens een beveiligingsincident vluchtige en niet-vluchtige sporen veiligstelt volgens de order of volatility, met hashes en een sluitende chain of custody.
kind: procedure
platform: Windows 10/11, Windows Server 2019/2022, Linux
difficulty: gevorderd
tech: [Forensics, PowerShell, Bash, Hashing, Logging]
tags: [forensics, forensisch, digitaal bewijs, evidence, order of volatility, rfc 3227, chain of custody, sha256, hash, triage, geheugendump, ram, live response, incident response, logboeken exporteren]
wp: [B1-K3-W2, P2-K2-W2]
related: [malware-ransomware-incident-procedure, incidentrespons-fasen, verdachte-processen-netwerkverbindingen, windows-security-event-ids-4624-4625, logbeheer-siem-concept]
rights: Lokale beheerrechten (Windows) of root/sudo (Linux)
status: general
errorcodes: []
source: IETF RFC 3227 - Guidelines for Evidence Collection and Archiving | https://datatracker.ietf.org/doc/html/rfc3227 | official | niet live gecontroleerd (2026-12)
source: NIST SP 800-86 - Guide to Integrating Forensic Techniques into Incident Response | https://csrc.nist.gov/publications/detail/sp/800-86/final | official | niet live gecontroleerd (2026-12)
---
## Doel

Bij een ernstig beveiligingsincident moet je soms achterhalen *hoe* een aanvaller is binnengekomen, wat er is aangeraakt of of er gegevens zijn gestolen — mogelijk zelfs voor juridische opvolging of verzekeringsclaims. Als systeembeheerder voer je geen volledig gerechtelijk onderzoek uit, maar je voorkomt wél dat sporen verloren gaan tijdens de eerste respons.

## Order of Volatility (RFC 3227)

Vluchtige gegevens verdwijnen zodra een systeem wordt herstart of uitgeschakeld. Verzamel bewijs daarom altijd van **meest vluchtig** naar **minst vluchtig**:

| Volgorde | Gegevenstype | Vluchtigheid | Voorbeeld |
| --- | --- | --- | --- |
| 1 | CPU-registers en cache | Extreem hoog (milliseconden) | Alleen relevant bij gespecialiseerd onderzoek |
| 2 | Werkgeheugen (RAM), netwerkstatus en draaiende processen | Zeer hoog (weg bij reboot) | Open TCP-verbindingen, ARP-tabel, actieve processen, malware in geheugen |
| 3 | Tijdelijke bestanden | Hoog | `%TEMP%`, `/tmp`, browsercaches |
| 4 | Lokale schijf en logboeken | Gemiddeld | Bestanden, register, Event Logs (`.evtx`), `/var/log` |
| 5 | Externe logging en monitoring | Laag | SIEM, firewalllogs, DHCP/DNS-logs |
| 6 | Fysieke configuratie, netwerktopologie en back-ups | Zeer laag | Switchconfiguraties, offline tapes, archieven |

## Forensische basisregels en Chain of Custody

1. **Werk zo min mogelijk op het besmette systeem.** Elke actie (zelfs het openen van een map of installeren van een tool) wijzigt tijdstempels en geheugen.
2. **Sla verzamelde gegevens nooit op de besmette schijf op.** Schrijf uitvoer direct naar een schone, vooraf geformatteerde USB-schijf of een afgeschermde netwerklocatie.
3. **Bereken direct cryptografische hashes (SHA-256).** Zo kun je later aantonen dat het bewijsbestand niet is gewijzigd.
4. **Werk altijd op een kopie, nooit op het origineel.** Maak bij een volledig schijfonderzoek een bit-voor-bit kopie (image) via een write-blocker of vanuit een live-omgeving.
5. **Houd een Chain of Custody bij.** Noteer in een logboek:
   - Wie heeft het bewijs verzameld (naam en functie)?
   - Wat is precies verzameld (hostnaam, serienummer, bestandsnaam, SHA-256-hash)?
   - Wanneer is het verzameld (datum + tijd in UTC)?
   - Waar is het opgeslagen en aan wie is het overgedragen?

## Commando's voor eerste triage (Windows)

Maak een doelmap aan op een externe schijf (in het voorbeeld `E:\Evidence\WKS-042`) en verzamel eerst vluchtige gegevens en daarna logboeken.

```powershell change admin
$dest = 'E:\Evidence\WKS-042'
New-Item -Path $dest -ItemType Directory -Force | Out-Null

# 1. Datum/tijd (UTC) en systeeminfo vastleggen
(Get-Date).ToUniversalTime().ToString('o') | Out-File "$dest\00-timestamp-utc.txt"
hostname | Out-File "$dest\00-timestamp-utc.txt" -Append

# 2. Netwerkverbindingen, ARP en routering
Get-NetTCPConnection | Select-Object LocalAddress, LocalPort, RemoteAddress, RemotePort, State, OwningProcess |
    Export-Csv "$dest\01-tcp-connections.csv" -NoTypeInformation
Get-NetNeighbor | Export-Csv "$dest\02-arp-cache.csv" -NoTypeInformation

# 3. Draaiende processen met volledige opdrachtregel
Get-CimInstance Win32_Process | Select-Object ProcessId, ParentProcessId, Name, CommandLine, CreationDate |
    Export-Csv "$dest\03-processes.csv" -NoTypeInformation

# 4. Event Logs exporteren (Security en System)
wevtutil epl Security "$dest\04-Security.evtx"
wevtutil epl System "$dest\05-System.evtx"
```

Bereken daarna direct SHA-256-hashes van alle verzamelde bestanden en sla het hash-overzicht op.

```powershell safe
Get-ChildItem 'E:\Evidence\WKS-042' -File |
    Get-FileHash -Algorithm SHA256 |
    Select-Object Hash, Path |
    Export-Csv 'E:\Evidence\WKS-042\99-hashes-sha256.csv' -NoTypeInformation
```

## Commando's voor eerste triage (Linux)

Verzamel vluchtige netwerk- en procesgegevens naar een extern gemount medium (`/mnt/evidence/srv-web01`).

```bash change admin
DEST="/mnt/evidence/srv-web01"
mkdir -p "$DEST"

date -u +"%Y-%m-%dT%H:%M:%SZ" > "$DEST/00-timestamp-utc.txt"
hostnamectl >> "$DEST/00-timestamp-utc.txt" 2>/dev/null || hostname >> "$DEST/00-timestamp-utc.txt"

ss -tulnap > "$DEST/01-network-connections.txt"
ip neigh > "$DEST/02-arp-cache.txt"
ps auxf > "$DEST/03-processes.txt"
who -a > "$DEST/04-logged-in-users.txt"

sha256sum "$DEST"/* > "$DEST/99-hashes-sha256.txt"
```

> [!INFO] Voor een volledige geheugendump (RAM) of forensische schijfimage worden in de praktijk gespecialiseerde tools gebruikt (zoals FTK Imager, WinPmem of LiME) door een CSIRT of forensisch specialist. Schakel bij een groot of juridisch gevoelig incident tijdig een specialist in.

## Voorbeelduitvoer

Voorbeeld van een gegenereerd hash-overzicht (`99-hashes-sha256.txt`, fictieve hashes):

```text output
3a7bd3e2360a3d29eea436fcfb7e44c735d117c42d1c1835420b6b9942dd4f1b  /mnt/evidence/srv-web01/00-timestamp-utc.txt
8f434346648f6b96df89dda901c5176b10a6d83961dd3c1ac88b59b2dc327aa4  /mnt/evidence/srv-web01/01-network-connections.txt
2c26b46b68ffc68ff99b453c1d30413413422d706483bfa0f98a5e886266e7ae  /mnt/evidence/srv-web01/03-processes.txt
```

## Veelvoorkomende fouten

- **Het systeem direct herstarten of uitzetten.** Daarmee gaan netwerkverbindingen, niet-opgeslagen malware in RAM en encryptiesleutels in het geheugen definitief verloren.
- **Een virusscanner draaien voordat bewijs is verzameld.** De scanner plaatst bestanden in quarantaine of verwijdert ze, waardoor onderzoek naar de oorzaak lastiger wordt.
- **Lokale tijd noteren zonder tijdzone.** Gebruik altijd UTC (of noteer expliciet `CET`/`CEST`), zodat je logs van firewalls, servers en clouddiensten foutloos naast elkaar kunt leggen.
- **Geen integriteitscontrole (hash) maken.** Zonder SHA-256-hash is achteraf niet te bewijzen dat een geëxporteerd logbestand onderweg niet is aangepast.

## Controle achteraf

1. Alle verzamelde bestanden staan op een extern, veilig opgeborgen opslagmedium (bij voorkeur alleen-lezen gekopieerd).
2. Elk bestand heeft een vastgelegde SHA-256-hash en een bijbehorende regel in het Chain of Custody-logboek.
3. Tijdstempels zijn genoteerd in UTC en eventuele klokafwijking van het besmette systeem is vastgelegd.

***

---
id: kwetsbaarheden-scannen-nmap
title: Kwetsbaarheden en open poorten scannen met Nmap
category: security
subcategory: Kwetsbaarhedenbeheer
description: Netwerken en hosts inventariseren op open poorten, draaiende services en bekende kwetsbaarheden met Nmap en Nmap Scripting Engine (NSE), inclusief veilige interpretatie.
kind: command
platform: Linux, Windows 10/11
difficulty: gemiddeld
tech: [Nmap, NSE, TCP/IP, Netwerksecurity]
tags: [nmap, portscan, poortscan, vulnerability scan, kwetsbaarheden scannen, nse, nmap scripting engine, -sV, -sS, -sC, -O, ssl-enum-ciphers, open poorten, netwerkscan, audit, security scan]
wp: [B1-K2-W1, P2-K1-W2, P2-K2-W1]
related: [poorten-veelgebruikt, netstat-ss, hardening-checklist-windows-linux, windows-firewall-regels, linux-ufw-firewall, tls-certificaten-openssl]
rights: Root/sudo (Linux) of Administrator met Npcap (Windows) voor SYN-scans, OS-detectie en UDP-scans
status: official
errorcodes: []
source: Nmap Reference Guide | https://nmap.org/book/man.html | official | niet live gecontroleerd (2026-12)
source: Nmap Scripting Engine (NSE) Documentation | https://nmap.org/book/nse.html | official | niet live gecontroleerd (2026-12)
---
## Doel

Met **Nmap** (Network Mapper) breng je in kaart welke hosts actief zijn, welke TCP- en UDP-poorten openstaan, welke softwareversies erop draaien en of er bekende zwakke configuraties aanwezig zijn (zoals verouderde TLS-versies of ongewenste SMB-instellingen). Dit helpt bij hardening, firewallcontroles en kwetsbaarhedenbeheer.

> [!WAARSCHUWING] Scan uitsluitend netwerken en systemen waarvoor je expliciete, schriftelijke toestemming hebt (bijvoorbeeld je eigen labomgeving of een goedgekeurde onderhoudstaak). Ongeautoriseerd scannen van externe of andermans netwerken is strafbaar (computervredebreuk) en kan IDS/IPS-systemen triggeren.

## Veelgebruikte Nmap-opties

| Optie | Werking | Opmerking |
| --- | --- | --- |
| `-sn` | Ping scan (host discovery, geen poortscan) | Snel overzicht van actieve hosts in een subnet |
| `-sS` | TCP SYN-scan (half-open) | Standaard bij root/admin; snel en netter dan volledige handshake |
| `-sT` | TCP Connect-scan | Gebruikt volledige 3-way handshake; werkt zonder root/admin |
| `-sU` | UDP-scan | Langzaam; beperk tot specifieke poorten (bijv. 53, 123, 161) |
| `-sV` | Service- en versiedetectie | Probeert applicatienaam en versienummer te achterhalen |
| `-O` | OS-detectie | Schat besturingssysteem op basis van TCP/IP-stack |
| `-p` | Poortselectie | Bijv. `-p 22,80,443`, `-p 1-1000` of `-p-` (alle 65535 poorten) |
| `--top-ports N` | Scant de `N` meest voorkomende poorten | Handig voor snelle scans (bijv. `--top-ports 100`) |
| `-sC` | Standaard NSE-scripts (`default` categorie) | Veilige basiscontroles (banner, SSH-keys, HTTP-titel) |
| `--script` | Specifieke NSE-scripts of categorieën uitvoeren | Bijv. `--script ssl-enum-ciphers` of `--script vuln` |
| `-oA naam` | Slaat uitvoer op in 3 formaten (`.nmap`, `.gnmap`, `.xml`) | Ideaal voor documentatie en vergelijking achteraf |
| `-T0` t/m `-T5` | Timing-template (`-T3` is standaard) | Gebruik `-T3` of `-T4` op LAN; vermijd `-T5` op productie |

## Commando's

Host discovery in een lokaal labsubnet (geen poortscan, alleen kijken welke hosts reageren).

```bash safe
nmap -sn 192.168.56.0/24
```

TCP SYN-scan met serviceversies en standaard NSE-scripts op één doelhost, met opslag van het rapport.

```bash safe admin
sudo nmap -sS -sV -sC -oA scan-web01 192.168.56.20
```

Alle 65535 TCP-poorten controleren op een server (om ook diensten op afwijkende poorten te vinden).

```bash safe admin
sudo nmap -sS -p- --min-rate 500 192.168.56.20
```

Gerichte configuratie- en kwetsbaarheidscontrole op TLS-ciphers (poort 443) en SMB-signing (poort 445).

```bash safe
nmap -p 443 --script ssl-enum-ciphers 192.168.56.20
nmap -p 445 --script smb2-security-mode 192.168.56.20
```

Brede kwetsbaarhedenscan met de NSE-categorie `vuln` (let op: kan diensten belasten en veel netwerkverkeer genereren).

```bash safe admin
sudo nmap -sV --script vuln -oN vuln-web01.txt 192.168.56.20
```

> [!LET OP] De categorie `--script vuln` is niet gegarandeerd volledig risicoloos op kwetsbare of verouderde embedded apparaten (zoals printers of PLC's). Plan scans op productieomgevingen altijd in een onderhoudsvenster en stem ze af met de beheerder.

Specifieke UDP-poorten controleren (DNS, NTP, SNMP).

```bash safe admin
sudo nmap -sU -p 53,123,161 192.168.56.20
```

## Poortstatussen interpreteren

- **`open`**: Een applicatie accepteert actief verbindingen op deze poort. Controleer of deze dienst echt nodig is.
- **`closed`**: De host reageert (bijv. TCP RST), maar er luistert geen dienst. De host is dus wel bereikbaar.
- **`filtered`**: Een firewall of pakketfilter blokkeert de probes; Nmap kan niet vaststellen of de poort open of dicht is.

## Voorbeelduitvoer

Voorbeelduitvoer van `sudo nmap -sS -sV -sC 192.168.56.20` (fictieve labserver):

```text output
Starting Nmap 7.94 ( https://nmap.org ) at 2026-12-01 10:15 CET
Nmap scan report for srv-web01.lab.local (192.168.56.20)
Host is up (0.00084s latency).
Not shown: 997 closed tcp ports (reset)
PORT    STATE SERVICE  VERSION
22/tcp  open  ssh      OpenSSH 8.9p1 Ubuntu 3ubuntu0.6 (Ubuntu Linux; protocol 2.0)
80/tcp  open  http     nginx 1.18.0 (Ubuntu)
|_http-title: Intranet Portaal
443/tcp open  ssl/http nginx 1.18.0 (Ubuntu)
|_ssl-date: TLS randomness does not represent time
Service Info: OS: Linux; CPE: cpe:/o:linux:linux_kernel

Service detection performed. Please report any incorrect results at https://nmap.org/submit/ .
Nmap done: 1 IP address (1 host up) scanned in 11.42 seconds
```

## Veelvoorkomende fouten

- **Alleen de standaard 1000 poorten scannen.** Een beheerder of aanvaller kan een dienst op een hoge poort (bijv. `8443` of `2222`) draaien. Gebruik voor een volledige audit `-p-`.
- **Nmap-versies blind als kwetsbaar verklaren.** Linux-distributies zoals Debian en Ubuntu passen backports van beveiligingspatches toe zonder het hoofdversienummer (zoals `OpenSSH 8.9p1`) te verhogen. Controleer op de server zelf met `apt list --installed` of de patch aanwezig is.
- **Denken dat Nmap een volledige kwetsbaarhedenscanner vervangt.** Nmap is sterk voor netwerk- en poortinventarisatie en losse NSE-checks, maar voor periodiek kwetsbaarhedenbeheer op schaal worden scanners zoals OpenVAS/Greenbone, Nessus of Qualys gebruikt.
- **Vergeten de uitvoer op te slaan.** Zonder `-oA` of `-oN` kun je de resultaten niet vergelijken na het aanpassen van firewallregels.

## Controle achteraf

1. Vergelijk elke gevonden `open` poort met het vastgestelde ontwerp of de serverinventarisatie; sluit onnodige diensten of beperk ze in de firewall.
2. Draai na het aanpassen van de firewall of TLS-configuratie exact dezelfde Nmap-opdracht opnieuw en verifieer dat de bevinding is verdwenen.
3. Berg scanrapporten veilig op: een lijst met open poorten en softwareversies is gevoelige informatie.

***

---
id: wachtwoordbeleid-laps
title: Wachtwoordbeleid en Windows LAPS configureren
category: security
subcategory: Toegangsbeheer
description: Domeinwachtwoordbeleid instellen volgens moderne richtlijnen en unieke, automatisch geroteerde lokale beheerderswachtwoorden inrichten met Windows LAPS.
kind: procedure
platform: Windows Server 2019/2022, Windows 10/11
difficulty: gemiddeld
tech: [Active Directory, Windows LAPS, Group Policy, PowerShell]
tags: [wachtwoordbeleid, password policy, laps, windows laps, local administrator, pass-the-hash, lateral movement, default domain policy, fine-grained password policy, pso, account lockout, Update-LapsADSchema, Get-LapsADPassword, gpo]
wp: [B1-K1-W3, B1-K2-W2, P2-K1-W2, P2-K2-W1]
related: [gpo-beheer-powershell, lokale-gebruikers-groepen, cia-triad-least-privilege, hardening-checklist-windows-linux, mfa-authenticatie, gecompromitteerd-account-afhandelen]
rights: Schema Admins (eenmalig voor LAPS-schema) en Domain Admins / gedelegeerde AD-rechten
status: official
errorcodes: []
source: Microsoft Learn - Windows LAPS overview | https://learn.microsoft.com/en-us/windows-server/identity/laps/laps-overview | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - Get started with Windows LAPS and Windows Server Active Directory | https://learn.microsoft.com/en-us/windows-server/identity/laps/laps-scenarios-windows-server-active-directory | official | niet live gecontroleerd (2026-12)
---
## Doel

Een sterk wachtwoordbeleid beschermt domeinaccounts tegen raden en brute-force-aanvallen. Daarnaast voorkomt **Windows LAPS** (Local Administrator Password Solution) dat alle werkstations en servers hetzelfde lokale beheerderswachtwoord delen — een veelgebruikte route voor aanvallers om na één besmetting het hele netwerk over te nemen (lateral movement / Pass-the-Hash).

## Modern wachtwoordbeleid in Active Directory

Het standaard wachtwoordbeleid van een AD-domein stel je in via de **Default Domain Policy** (onder `Computer Configuration > Policies > Windows Settings > Security Settings > Account Policies`). Wil je strengere eisen voor bijvoorbeeld beheeraccounts, dan gebruik je een **Fine-Grained Password Policy (PSO)** in plaats van een extra GPO.

| Instelling | Praktijkrichtlijn (MBO / modern beleid) | Toelichting |
| --- | --- | --- |
| Minimale lengte | Minimaal 12–14 tekens (voor admins liever 16+) | Lengte weegt zwaarder dan complexe symbolen |
| Wachtwoordgeschiedenis | 24 wachtwoorden onthouden | Voorkomt direct hergebruik |
| Maximale geldigheidsduur | Niet te kort; moderne richtlijnen (NIST/NCSC) raden verplicht periodiek wijzigen af *mits* sterke wachtwoorden en MFA actief zijn | Verplicht elke 30–90 dagen wijzigen leidt vaak tot voorspelbare patronen (`Welkom01!`, `Welkom02!`) |
| Account lockout threshold | 5 tot 10 ongeldige pogingen | Remt brute-force af zonder gebruikers direct bij een typfout te blokkeren |
| Lockout duration / observation window | 15 tot 30 minuten | Voorkomt blijvende DoS door vergrendelde accounts |

Huidig domeinwachtwoordbeleid bekijken met PowerShell:

```powershell safe
Get-ADDefaultDomainPasswordPolicy | Select-Object MinPasswordLength, PasswordHistoryCount, MaxPasswordAge, LockoutThreshold, LockoutDuration, ComplexityEnabled
```

## Windows LAPS versus Legacy Microsoft LAPS

Sinds de beveiligingsupdates van april 2023 is **Windows LAPS** ingebouwd in ondersteunde versies van Windows 10, Windows 11 en Windows Server 2019/2022 (en standaard aanwezig in nieuwere versies).

| Kenmerk | Legacy Microsoft LAPS | Ingebouwd Windows LAPS |
| --- | --- | --- |
| Installatie op clients | Aparte MSI-agent uitrollen | Standaard ingebouwd in het OS |
| Versleuteling in AD | Onversleuteld opgeslagen in AD-attribuut | Ondersteunt versleutelde opslag in AD (bijv. bij DFL 2016+) en Entra ID |
| Wachtwoordgeschiedenis | Nee | Ja (optioneel bij versleutelde opslag) |
| Integratie met Entra ID | Nee | Ja |

> [!VERIFIEER] Controleer voor uitrol of alle clients en servers minimaal de updates van april 2023 (of nieuwer) hebben geïnstalleerd en wat het Domain Functional Level (DFL) is als je LAPS-wachtwoordversleuteling in Active Directory wilt inschakelen.

## Stappenplan: Windows LAPS inrichten in Active Directory

### 1. AD-schema uitbreiden (eenmalig)

Voer dit uit als lid van `Schema Admins` op een domeincontroller met de `LAPS` PowerShell-module:

```powershell change admin
Import-Module LAPS
Update-LapsADSchema
```

### 2. Rechten instellen op de computer-OU's

Computers moeten hun eigen LAPS-wachtwoord mogen wegschrijven naar Active Directory. Daarnaast geef je uitsluitend een specifieke beheergroep (least privilege) leesrechten op het wachtwoord.

```powershell change admin
# Geef computers in de OU recht om hun eigen LAPS-wachtwoord op te slaan
Set-LapsADComputerSelfPermission -Identity "OU=Werkstations,DC=contoso,DC=local"

# Geef alleen de helpdesk/beheergroep leesrechten op het opgeslagen wachtwoord
Set-LapsADReadPasswordPermission -Identity "OU=Werkstations,DC=contoso,DC=local" -AllowedPrincipals "CONTOSO\GRP-LAPS-Readers"
```

### 3. Group Policy configureren

1. Open **Group Policy Management** en maak een nieuwe GPO (bijvoorbeeld `GPO-SEC-WindowsLAPS`), gekoppeld aan `OU=Werkstations`.
2. Ga naar **Computer Configuration > Policies > Administrative Templates > System > LAPS**.
3. Stel minimaal deze beleidsinstellingen in:
   - **Configure password backup directory**: `Backup the password to Active Directory`.
   - **Password Settings**: kies complexiteit (bijv. hoofdletters, kleine letters, cijfers en speciale tekens), lengte (bijv. `16` tekens) en maximale leeftijd (bijv. `30` dagen).
   - **Name of administrator account to manage**: laat leeg voor de ingebouwde Administrator (SID -500), of vul een eigen lokaal beheeraccount in.
   - **Configure password encryption** (aanbevolen bij DFL 2016+): `Enabled`.

### 4. Wachtwoord opvragen bij onderhoud

Wanneer een beheerder lokaal moet inloggen op werkstation `WKS-042`:

```powershell safe admin
Get-LapsADPassword -Identity "WKS-042" -AsPlainText
```

## Voorbeelduitvoer

Voorbeelduitvoer van `Get-ADDefaultDomainPasswordPolicy` en `Get-LapsADPassword` (fictieve gegevens):

```text output
MinPasswordLength    : 14
PasswordHistoryCount : 24
MaxPasswordAge       : 00:00:00
LockoutThreshold     : 5
LockoutDuration      : 00:30:00
ComplexityEnabled    : True
```

```text output
ComputerName  Account        Password            ExpirationTimestamp
------------  -------        --------            -------------------
WKS-042       Administrator  K9#mP2!vX8qR4@nL    31-12-2026 10:00:00
```

## Veelvoorkomende fouten

- **Wachtwoordbeleid in een aparte GPO op een OU zetten.** In Active Directory geldt een GPO-wachtwoordbeleid voor domeinaccounts alleen op de **Default Domain Policy** (domeinniveau). Voor afwijkende groepen moet je een Fine-Grained Password Policy (PSO) gebruiken.
- **Vergeten `Set-LapsADComputerSelfPermission` uit te voeren.** De client kan het nieuwe wachtwoord dan niet opslaan in AD; je ziet fouten in het Event Log onder `Applications and Services Logs > Microsoft > Windows > LAPS > Operational`.
- **Te ruime leesrechten op het LAPS-attribuut.** Als te veel groepen (of `Authenticated Users`) leesrechten hebben, kan elke gebruiker lokale beheerderswachtwoorden uitlezen.
- **Geen apart lokaal beheeraccount of vergeten te roteren na gebruik.** Als een beheerder het LAPS-wachtwoord heeft gebruikt, is het goede praktijk om de vervaldatum direct te verkorten zodat het wachtwoord snel opnieuw wordt geroteerd.

## Controle achteraf

1. Voer `gpupdate /force` uit op een testwerkstation in de OU en controleer het LAPS Operational-logboek op een geslaagde wachtwoordrotatie.
2. Vraag met een account uit `GRP-LAPS-Readers` het wachtwoord op via `Get-LapsADPassword` en test of een gewoon gebruikersaccount toegang geweigerd krijgt.
3. Controleer dat twee verschillende werkstations inderdaad twee volledig verschillende lokale beheerderswachtwoorden hebben.

***

---
id: gecompromitteerd-account-afhandelen
title: Gecompromitteerd gebruikers- of beheeraccount afhandelen
category: security
subcategory: Incidentrespons
description: Stapsgewijze procedure voor het direct indammen, onderzoeken en veilig herstellen van een gecompromitteerd Active Directory- of Microsoft 365/Entra ID-account.
kind: procedure
platform: Windows Server 2019/2022, Microsoft 365 / Entra ID
difficulty: gemiddeld
tech: [Active Directory, Entra ID, PowerShell, Incident Response, MFA]
tags: [gecompromitteerd account, compromised account, account takeover, phishing, sessies intrekken, revoke sessions, wachtwoord reset, mfa reset, inbox rules, doorstuurregels, active directory, entra id, domain admin, incident response]
wp: [B1-K3-W1, B1-K3-W2, P2-K2-W2]
related: [phishingincident-procedure, windows-security-event-ids-4624-4625, mfa-authenticatie, incidentrespons-fasen, entra-id-gebruikers-groepen-graph, malware-ransomware-incident-procedure]
rights: Account Operators / Domain Admins (AD) en User Administrator / Global Administrator (Entra ID)
status: general
errorcodes: [4624, 4625, 4728, 4732]
source: Microsoft Learn - Respond to a compromised cloud email account | https://learn.microsoft.com/en-us/defender-office-365/responding-to-a-compromised-email-account | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - Active Directory PowerShell Module | https://learn.microsoft.com/en-us/powershell/module/activedirectory/ | official | niet live gecontroleerd (2026-12)
---
## Doel

Zodra er aanwijzingen zijn dat een aanvaller toegang heeft tot een gebruikers- of beheeraccount — bijvoorbeeld na een phishingklik, een melding van *impossible travel*, verdachte MFA-verzoeken of ongewenst verzonden e-mails — moet je het account direct afschermen, actieve sessies beëindigen en controleren of de aanvaller achterdeurtjes heeft achtergelaten.

## Beslismoment vooraf: normaal account of beheeraccount?

- **Standaard gebruikersaccount:** doorloop stap 1 t/m 5 hieronder.
- **Beheeraccount (Domain Admin, Global Admin, Backup Admin, serviceaccount met hoge rechten):** **escaleer direct** naar een senior beheerder / security officer. Ga uit van mogelijke volledige domein- of tenantcompromittering, controleer alle recente wijzigingen in AD/Entra en wijzig geen sporen voordat logs zijn veiliggesteld.

## Stap 1: Direct indammen (Containment)

Een wachtwoord wijzigen is **niet genoeg**: bestaande sessietokens (zoals OAuth refresh tokens in Microsoft 365) blijven vaak nog actief.

1. **Blokkeer het account tijdelijk** (of reset direct het wachtwoord naar een lang, willekeurig wachtwoord).
2. **Trek alle actieve sessies en tokens in** in Entra ID / Microsoft 365.
3. **Controleer en verwijder onbekende MFA-methoden** (een aanvaller registreert vaak direct een eigen authenticator-app of telefoonnummer als persistentie).

In Active Directory: account direct uitschakelen en status controleren.

```powershell change admin
Disable-ADAccount -Identity "j.jansen"
Get-ADUser -Identity "j.jansen" -Properties Enabled, LockedOut, PasswordLastSet, LastLogonDate |
    Select-Object SamAccountName, Enabled, LockedOut, PasswordLastSet, LastLogonDate
```

In Microsoft Graph PowerShell (Entra ID): alle actieve aanmeldsessies intrekken.

```powershell change admin
Connect-MgGraph -Scopes "User.ReadWrite.All"
Revoke-MgUserSignInSession -UserId "j.jansen@contoso.nl"
```

> [!VERIFIEER] De benodigde Microsoft Graph-module (`Microsoft.Graph.Users.Actions`) en app-permissies kunnen per organisatie verschillen. Je kunt sessies ook direct intrekken via het **Microsoft Entra admin center** onder *Users > [gebruiker] > Revoke sessions*.

## Stap 2: Onderzoek naar persistentie en schade

Voordat je het account weer vrijgeeft, controleer je wat de aanvaller heeft gedaan:

1. **Aanmeldlogs controleren:** bekijk Entra ID Sign-in logs (buitenlandse IP-adressen, onbekende browsers/apparaten) en on-premises Windows Security-logs (`4624`, `4625`, `4648`).
2. **Mailbox en doorstuurregels (Microsoft 365 / Exchange):** aanvallers maken vaak onopvallende inbox-regels aan die e-mails met woorden als *factuur*, *betaling* of *security* verplaatsen naar *RSS Feeds* of *Verwijderde items*, of doorsturen naar een extern adres.
3. **OAuth-applicaties:** controleer of de gebruiker (of aanvaller) toestemming heeft gegeven aan een kwaadaardige Enterprise Application.
4. **Groepslidmaatschappen en nieuwe accounts:** controleer in AD of het account (of via dit account) aan beheergroepen is toegevoegd.

Groepslidmaatschappen en recente accountwijzigingen in Active Directory controleren:

```powershell safe
Get-ADPrincipalGroupMembership -Identity "j.jansen" | Select-Object Name, GroupScope, GroupCategory
Get-ADUser -Identity "j.jansen" -Properties WhenChanged, PasswordLastSet, BadPwdCount |
    Select-Object SamAccountName, WhenChanged, PasswordLastSet, BadPwdCount
```

## Stap 3: Werkstation controleren

Als het account is gecompromitteerd via een kwaadaardige bijlage of download (infostealer) in plaats van alleen een phishingpagina, dan kan het werkstation zelf ook besmet zijn.

- Laat een volledige AV/EDR-scan draaien of isoleer het werkstation bij twijfel (zie de malware-incidentprocedure).
- Reset het wachtwoord pas definitief als je zeker weet dat het apparaat van de gebruiker schoon is.

## Stap 4: Veilig herstellen en vrijgeven

1. **Verifieer de identiteit van de gebruiker out-of-band** (bijvoorbeeld telefonisch via een bekend nummer of persoonlijk aan de balie) — stuur een nieuw wachtwoord **nooit** naar de mogelijk gecompromitteerde mailbox.
2. **Stel een nieuw, sterk wachtwoord in** en vink aan dat de gebruiker het bij volgende aanmelding moet wijzigen.
3. **Laat de gebruiker MFA opnieuw registreren** met een gecontroleerde methode (bij voorkeur phishing-bestendige MFA zoals FIDO2/passkey of Authenticator met number matching).
4. **Schakel het account weer in.**

Wachtwoord resetten en account heractiveren in Active Directory:

```powershell change admin
$pwd = Read-Host -Prompt "Voer tijdelijk sterk wachtwoord in" -AsSecureString
Set-ADAccountPassword -Identity "j.jansen" -Reset -NewPassword $pwd
Set-ADUser -Identity "j.jansen" -ChangePasswordAtLogon $true
Enable-ADAccount -Identity "j.jansen"
```

## Voorbeelduitvoer

Voorbeelduitvoer van de account- en groepscontrole in Active Directory (fictieve gegevens):

```text output
SamAccountName Enabled LockedOut PasswordLastSet     LastLogonDate
-------------- ------- --------- ---------------     -------------
j.jansen         False     False 14-08-2026 09:12:40 01-12-2026 08:55:11

Name               GroupScope GroupCategory
----               ---------- -------------
Domain Users           Global      Security
GRP-Financien          Global      Security
GRP-VPN-Gebruikers     Global      Security
```

## Veelvoorkomende fouten

- **Alleen het wachtwoord wijzigen zonder sessies in te trekken.** De aanvaller blijft via een actief refresh token nog uren of dagen toegang houden tot e-mail en OneDrive.
- **Vergeten de MFA-methoden te controleren.** Als de aanvaller een tweede authenticator-app heeft toegevoegd, kan hij na een wachtwoordreset soms opnieuw toegang forceren of goedkeuringen misbruiken.
- **Inbox-regels en extern doorsturen overslaan.** Zelfs nadat de aanvaller is buitengesloten, blijven gevoelige e-mails anders doorgestuurd worden naar een extern adres.
- **Geen datalekbeoordeling doen.** Als de aanvaller toegang had tot een mailbox of SharePoint met persoonsgegevens, moet dit gemeld worden bij de privacy-/securityverantwoordelijke.

## Controle achteraf

1. Er verschijnen geen nieuwe verdachte aanmeldingen meer in Entra ID of Windows Security-logs.
2. Alle inbox-regels, doorstuuradressen, OAuth-toestemmingen en MFA-methoden van de gebruiker zijn geverifieerd en schoon.
3. De gebruiker kan weer normaal inloggen met een nieuw wachtwoord en geldige MFA.
4. Het incident is gedocumenteerd inclusief oorzaak (bijv. phishing) en eventuele vervolgacties (zoals het blokkeren van de phishing-URL).

***

---
id: logbeheer-siem-concept
title: Centraal logbeheer en SIEM: concept, architectuur en use-cases
category: security
subcategory: Logging en monitoring
description: Hoe centraal logbeheer en een SIEM werken: van logbronnen, Syslog en Windows Event Forwarding tot normalisatie, correlatieregels, alerting en retentie.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [SIEM, Syslog, Windows Event Forwarding, Logging, SOC]
tags: [siem, logbeheer, central logging, syslog, rsyslog, wef, windows event forwarding, correlatie, correlation rules, alerting, soc, soar, wazuh, sentinel, splunk, elastic, retentie, ntp, false positive]
wp: [B1-K2-W1, P2-K1-W2, P2-K2-W1, P2-K2-W2]
related: [windows-security-event-ids-4624-4625, logs-verzamelen-interpreteren, linux-systemctl-journalctl, incidentrespons-fasen, cisco-logging-klok-ntp, monitoring-alerting-ontwerp]
rights: Beheerrechten op logbronnen en logserver/SIEM-platform
status: general
errorcodes: []
source: NIST SP 800-92 - Guide to Computer Security Log Management | https://csrc.nist.gov/publications/detail/sp/800-92/final | official | niet live gecontroleerd (2026-12)
source: NCSC - Handreiking Logging en Monitoring | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Losse logbestanden op tientallen servers, switches en firewalls zijn bij een incident bijna niet te overzien. Bovendien worden lokale logs snel overschreven of door een aanvaller gewist om sporen uit te wissen. **Centraal logbeheer** verzamelt alle logs op één veilige plek, en een **SIEM** (Security Information and Event Management) legt automatisch verbanden tussen gebeurtenissen uit verschillende systemen om aanvallen vroegtijdig te signaleren.

## Vergelijking: lokaal loggen, centrale logserver, SIEM en SOAR

| Oplossing | Wat doet het? | Voorbeelden | Typisch gebruik |
| --- | --- | --- | --- |
| **Lokale logging** | Logs blijven op het apparaat zelf staan | Windows Event Viewer, `/var/log`, Cisco buffer | Basis troubleshooting op één systeem |
| **Centrale logserver** | Verzamelt en doorzoekt logs op één plek | rsyslog, Graylog, Loki | Overzicht, langere retentie, sneller foutzoeken |
| **SIEM** | Verzamelt, normaliseert, correleert events uit meerdere bronnen en genereert security-alerts | Wazuh, Microsoft Sentinel, Elastic Security, Splunk | Detectie van aanvallen, incidentonderzoek, compliance |
| **SOAR** | Automatiseert reacties op SIEM-alerts via playbooks | Microsoft Sentinel Playbooks, Cortex XSOAR | Automatisch IP blokkeren, account uitschakelen, ticket aanmaken |

## Architectuur van een SIEM-keten

Een typische log- en SIEM-keten bestaat uit vijf stappen:

1. **Logbronnen (Sources):** domeincontrollers, servers (Windows/Linux), firewalls, switches, VPN-gateways, proxy's, EDR en clouddiensten (Microsoft 365 / Entra ID).
2. **Verzamelen en doorsturen (Collection / Forwarding):**
   - **Syslog:** standaardprotocol voor Linux en netwerkapparatuur (UDP/514 of TCP/514; voor versleuteld transport **Syslog over TLS op TCP/6514**).
   - **Windows Event Forwarding (WEF)** of een **SIEM-agent** (zoals Wazuh-agent, Azure Monitor Agent, Winlogbeat) voor Windows-systemen.
   - **API-koppelingen** voor cloudplatformen (Entra ID, AWS CloudTrail, Microsoft 365).
3. **Parsen en normaliseren:** ruwe logregels van verschillende fabrikanten worden omgezet naar één uniform veldschema (bijvoorbeeld `source.ip`, `user.name`, `event.action`). Daardoor werkt één zoekopdracht over zowel Cisco-, Linux- als Windows-logs.
4. **Opslag en retentie:** logs worden geïndexeerd en voor een afgesproken termijn bewaard (bijv. 30–90 dagen warm/snel doorzoekbaar en 6–12 maanden in goedkope archiefopslag).
5. **Correlatie en alerting:** regels combineren meerdere losse events tot één melding voor het beheerteam of SOC.

## Voorbeelden van praktische SIEM-correlatieregels

| Use-case | Gecombineerde events | Waarom relevant? |
| --- | --- | --- |
| Brute-force gevolgd door succes | > 10x Windows `4625` (of SSH failed) binnen 5 min gevolgd door 1x `4624` vanaf hetzelfde IP | Aanvaller heeft wachtwoord geraden |
| Privilege escalation | Gebruiker toegevoegd aan `Domain Admins` (`4728`) buiten onderhoudsvenster | Mogelijke overname van AD |
| Impossible travel | Geslaagde cloud-aanmelding uit Nederland en 15 minuten later uit een ander continent | Gestolen sessie of wachtwoord |
| Log tampering | Windows Security-log gewist (`1102`) of auditbeleid aangepast (`4719`) | Aanvaller wist sporen uit |
| Data-exfiltratie | Abnormaal hoog uitgaand dataverkeer op firewall naar onbekend extern IP 's nachts | Mogelijke diefstal van bestanden bij ransomware |

## Praktisch voorbeeld: Linux rsyslog doorsturen naar een centrale logserver

Een minimale configuratie in `/etc/rsyslog.d/90-central-siem.conf` om alle logs via TCP naar een centrale logserver (`10.10.50.10`, poort `514`) te sturen. Gebruik in productie bij voorkeur TLS (poort `6514`).

```ini change admin
# Stuur alle faciliteiten en prioriteiten via TCP (@@) naar de centrale logserver
*.* @@10.10.50.10:514
```

Herstart daarna `rsyslog` en stuur een testbericht met `logger`:

```bash change admin
sudo systemctl restart rsyslog
logger -p auth.warning "SIEM-TEST: centrale logging controle vanaf srv-web01"
```

> [!TIP] Zorg dat **alle** logbronnen én de SIEM-server met dezelfde NTP-tijdbron synchroniseren (bij voorkeur opslag in **UTC**). Zonder gelijke klokken klopt de tijdslijn tussen firewall, domeincontroller en webserver niet meer.

## Voorbeelduitvoer

Voorbeeld van een genormaliseerde SIEM-melding in JSON-achtige weergave (fictieve gegevens):

```text output
timestamp       : 2026-12-01T09:15:02Z
rule.name       : Brute Force gevolgd door geslaagde RDP-aanmelding
rule.severity   : HIGH
source.ip       : 198.51.100.42
host.name       : SRV-APP01.contoso.local
user.name       : j.jansen
event.sequence  : 14x EventID 4625 (0xC000006A) -> 1x EventID 4624 (LogonType 10)
```

## Veelvoorkomende fouten

- **Geen NTP-synchronisatie.** Als de firewall 4 minuten voorloopt op de domeincontroller, falen correlatieregels die events binnen een tijdvenster koppelen.
- **Alles loggen zonder filter of afstemming (alert fatigue).** Duizenden onbelangrijke meldingen per dag zorgen ervoor dat beheerders echte waarschuwingen missen (false positives verbergen echte incidenten).
- **Vergeten de logserver zelf te beveiligen.** Een centrale logserver bevat extreem gevoelige informatie; scherm deze af in een apart beheer-VLAN met MFA en beperkte toegang.
- **Privacy (AVG) negeren.** Logs bevatten gebruikersnamen en IP-adressen (persoonsgegevens). Leg een duidelijke bewaartermijn (retentie) en toegangsbeperking vast.

## Controle achteraf

1. Test per kritieke logbron (DC, firewall, Linux-server) of een testevent daadwerkelijk binnen enkele seconden in de centrale logserver/SIEM verschijnt.
2. Controleer of tijdstempels van alle bronnen overeenkomen (NTP actief).
3. Test minstens één waarschuwingsregel (bijv. bewust 5 mislukte aanmeldingen op een testaccount) om te verifiëren dat het alert echt aankomt bij de juiste ontvanger.

***

---
id: back-ups-beschermen-tegen-ransomware
title: Back-ups beschermen tegen ransomware: 3-2-1-1-0, immutability en air-gap
category: security
subcategory: Continuiteit en back-up
description: Hoe je voorkomt dat ransomware ook je back-ups versleutelt of verwijdert, met de 3-2-1-1-0-regel, immutable storage, air-gap, netwerkscheiding en hersteltesten.
kind: concept
platform: Windows Server 2019/2022, Linux, Platformonafhankelijk
difficulty: gemiddeld
tech: [Back-up, Ransomware, Immutability, Storage, Windows Server]
tags: [backup, back-up, ransomware, 3-2-1-1-0, immutable, immutability, worm, air-gap, offline backup, vss, shadow copy, restore test, continuiteit, disaster recovery, object lock, hardened repository]
wp: [B1-K2-W1, P2-K1-W2, P2-K2-W1, P2-K2-W2]
related: [backup-herstelprocedure, malware-ransomware-incident-procedure, windows-server-backup-wbadmin, sql-backup-restore, bash-backup-cron, ha-dr-p2v-v2v-concept]
rights: Beheerrechten op back-upinfrastructuur en opslagsystemen
status: general
errorcodes: []
source: NCSC - Ransomware en back-ups | https://www.ncsc.nl/onderwerpen/ransomware | official | niet live gecontroleerd (2026-12)
source: CISA - StopRansomware Guide | https://www.cisa.gov/stopransomware | official | niet live gecontroleerd (2026-12)
---
## Doel

Een goede back-up is je laatste redmiddel bij ransomware. Daarom vallen moderne ransomwaregroepen **eerst** je back-ups aan: ze verwijderen lokale schaduwkopieën (VSS), zoeken naar gekoppelde NAS-shares, loggen in op de back-upserver met gestolen domeinbeheerder-gegevens en wissen of versleutelen alle herstelpunten voordat ze de productieservers raken. Met een ransomware-bestendig back-upontwerp voorkom je dat een aanvaller je herstelmogelijkheden kan vernietigen.

## De 3-2-1-1-0-regel uitgelegd

De klassieke 3-2-1-regel is uitgebreid naar **3-2-1-1-0** om specifiek tegen ransomware te beschermen:

| Cijfer | Betekenis | Praktijkvoorbeeld |
| --- | --- | --- |
| **3** | Minimaal 3 kopieën van je data | 1x productiedata + 2x back-up |
| **2** | Op 2 verschillende soorten opslagmedia | Bijv. lokale back-upserver/NAS én cloud object storage of tape |
| **1** | Minimaal 1 kopie op een externe locatie (offsite) | Ander datacenter, cloudregio of brandkluis buiten het pand |
| **1** | Minimaal 1 kopie **offline (air-gapped)** of **immutable (onveranderbaar)** | Tape uit de drive, losgekoppelde schijf of WORM/Object Lock |
| **0** | **0 fouten** na automatische verificatie en periodieke hersteltesten | Regelmatige restore-test in een geïsoleerde testomgeving |

## Beschermingsmechanismen vergeleken

| Maatregel | Hoe werkt het? | Sterkte tegen ransomware | Aandachtspunt |
| --- | --- | --- | --- |
| **Offline / Air-gap** | Opslagmedium is fysiek losgekoppeld van netwerk en stroom (bijv. geroteerde tapes of offline schijven) | Zeer hoog: via het netwerk niet bereikbaar | Handmatig wisselen kost tijd; RPO is vaak groter |
| **Immutable storage (WORM)** | Bestanden kunnen gedurende een vaste retentieperiode niet gewijzigd of verwijderd worden, zelfs niet door een admin (bijv. S3 Object Lock in Compliance Mode, Linux Hardened Repository) | Zeer hoog: ook met gestolen admin-wachtwoord niet te wissen | Let op retentie-instellingen en kosten; klokmanipulatie voorkomen |
| **Identiteits- en netwerkscheiding** | Back-upserver is **geen** lid van Active Directory, staat in een apart management-VLAN en gebruikt eigen accounts + MFA | Hoog: gestolen Domain Admin-account geeft niet direct toegang tot back-ups | Vereist discipline in wachtwoordbeheer en patchbeheer |
| **Snapshots (VM / SAN / VSS)** | Snelle tijdopname op dezelfde opslaglaag | Beperkt: handig bij gebruikersfouten, maar vaak kwetsbaar bij ransomware | **Geen** volwaardige back-up; aanvallers wissen VSS vaak direct |

## Belangrijke hardening-maatregelen voor back-ups

1. **Zet de back-upserver buiten het AD-domein.** Als een aanvaller `Domain Admin` bemachtigt, mag hij daarmee niet kunnen inloggen op de back-upconsole of opslag.
2. **Gebruik aparte beheeraccounts met MFA** (en waar mogelijk *four-eyes principle* / multi-person approval voor het verwijderen van back-ups).
3. **Geen permanente SMB-koppelingen.** Koppel een back-up-NAS nooit als vaste netwerkschijf (zoals `Z:\`) op werkstations of productieservers. Laat de back-upserver data ophalen (*pull*) in plaats van dat clients rechtstreeks naar de opslag schrijven (*push*).
4. **Beperk netwerktoegang.** Sta via firewallregels alleen de strikt noodzakelijke back-uppoorten toe vanuit de back-upserver naar de opslag, en blokkeer SMB/RDP vanaf gebruikers-VLAN's.
5. **Monitor op verdachte back-upactiviteit.** Stel alerts in op het verwijderen van schaduwkopieën (`vssadmin delete shadows`), mislukte back-upjobs of onverwachte wijzigingen in retentiebeleid.

## Praktische controles (Windows en Linux)

Op Windows controleren of Volume Shadow Copies (VSS) aanwezig zijn (alleen lezen):

```cmd safe admin
vssadmin list shadows
vssadmin list shadowstorage
```

Op Linux bekijken of een belangrijk back-uparchief of script het `immutable`-attribuut (`i`) heeft via `lsattr`:

```bash safe
lsattr /srv/backup/archief-2026-12-01.tar.gz
```

Op een Linux-systeem een afgerond archiefbestand tijdelijk tegen wijzigen en verwijderen beschermen met `chattr +i` (let op: op een echt hardened repository wordt dit gecombineerd met een niet-root serviceaccount zonder `sudo`-rechten, zodat een aanvaller het niet eenvoudig met `chattr -i` kan terugdraaien):

```bash change admin
sudo chattr +i /srv/backup/archief-2026-12-01.tar.gz
```

> [!LET OP] `chattr +i` op zichzelf stopt een aanvaller niet als hij `root`-rechten op dezelfde machine heeft, omdat `root` het attribuut weer kan verwijderen met `chattr -i`. Combineer het daarom altijd met een apart, niet-domeingekoppeld systeem, uitgeschakelde SSH/root-toegang en bij voorkeur externe Object Lock / WORM-opslag.

## Voorbeelduitvoer

Voorbeelduitvoer van `lsattr` waarbij de `i` aangeeft dat het bestand immutable is (fictief pad):

```text output
----i---------e------- /srv/backup/archief-2026-12-01.tar.gz
```

Wanneer een gebruiker of script probeert dit bestand te verwijderen (`rm`), weigert het bestandssysteem de actie met `Operation not permitted`.

## Veelvoorkomende fouten

- **De back-upserver lid maken van Active Directory.** Bij een domeinovername kan de aanvaller binnen enkele minuten alle back-upjobs stoppen en repositories wissen.
- **Nooit een hersteltest (restore test) uitvoeren.** Een back-up die niet is getest, kan corrupt zijn, de encryptiesleutel missen of belangrijke databases overslaan.
- **Vergeten de back-upconfiguratie en encryptiesleutels zelf te back-uppen.** Als de back-upserver zelf versleuteld raakt, heb je de configuratieback-up en het herstelwachtwoord offline (bijv. in een fysieke kluis) nodig om data terug te zetten.
- **Cloud-sync (OneDrive/SharePoint) aanzien voor een back-up.** Synchronisatie kopieert versleutelde bestanden direct mee naar de cloud; versiebeheer helpt beperkt, maar vervangt geen losse, immutable back-up.

## Controle achteraf

1. Controleer of minstens één back-upkopie echt **immutable** of **offline** staat en niet bereikbaar is met gewone domeinbeheerrechten.
2. Verifieer dat de back-upserver niet is gekoppeld aan Active Directory en dat MFA actief is op de back-upconsole en cloudopslag.
3. Voer volgens planning een **volledige restore-test** uit in een geïsoleerd test-VLAN en leg de gemeten hersteltijd (RTO) en eventuele fouten vast.
