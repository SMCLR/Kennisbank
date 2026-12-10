---
id: malware-soorten-virus-worm-trojan
title: Malwaresoorten onderscheiden: virus, worm, trojan, spyware en rootkit
category: security
subcategory: dreigingen
description: Overzicht van de belangrijkste malwarefamilies, hoe ze zich verspreiden en welke schade ze aanrichten.
kind: concept
platform: Platformonafhankelijk
difficulty: beginner
tech: [Microsoft Defender, PowerShell]
tags: [malware, virus, worm, trojan, rootkit]
wp: [P2-K2-W2]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Door een besmetting goed te benoemen weet je hoe ze zich verspreidt en wat je als eerste moet doen. Een stuk malware kan meerdere eigenschappen combineren: een trojan kan bijvoorbeeld spyware installeren.

## Overzicht

| Soort | Verspreiding | Typische schade | Eerste aandachtspunt |
|---|---|---|---|
| Virus | Hecht zich aan een bestand of macro en heeft uitvoering nodig | Beschadigde bestanden, verdere besmetting | Welke bestanden en shares zijn geopend? |
| Worm | Verspreidt zichzelf via het netwerk, vaak via een kwetsbaarheid | Snelle uitbraak, netwerkbelasting | Isoleren en patchen |
| Trojan | Doet zich voor als nuttig programma | Achterdeur, extra downloads | Herkomst van de installatie |
| Spyware | Meegeleverd of heimelijk geïnstalleerd | Meekijken, toetsaanslagen en gegevens stelen | Wachtwoorden en sessies als gelekt beschouwen |
| Rootkit | Nestelt zich diep, tot in kernel of opstartproces | Verbergt processen, bestanden en andere malware | Systeem niet meer vertrouwen, opnieuw installeren |
| Ransomware | Via trojan, gestolen account of lek | Versleuteling en afpersing | Back-ups beschermen |

## Stappen bij een melding

1. Koppel het apparaat los van het netwerk volgens de interne procedure, vooral bij een vermoeden van een worm.
2. Noteer detectienaam, bestandspad en tijdstip.
3. Bekijk op Windows de status en de detecties van Defender.

```powershell
Get-MpComputerStatus | Select-Object RealTimeProtectionEnabled, AntivirusSignatureLastUpdated
Get-MpThreatDetection | Select-Object InitialDetectionTime, ProcessName, Resources
Start-MpScan -ScanType FullScan
```

4. Vermoed je een rootkit, plan dan een offline scan. Let op: de computer herstart direct, dus sla eerst werk op.

```powershell
Start-MpWDOScan
```

## Aandachtspunten

- Een detectienaam van een scanner is een aanwijzing, geen volledig beeld. Een gevonden dropper kan al andere malware hebben opgehaald.
- Opschonen is niet hetzelfde als herstellen: bij rootkits en trojans met beheerrechten is herinstallatie de veilige keuze.

## Controle achteraf

1. Een nieuwe scan met actuele definities geeft geen detecties.
2. De besmettingsbron is bekend of als onbekend vastgelegd.
3. Getroffen accounts hebben een nieuw wachtwoord en hun sessies zijn ingetrokken.
4. Andere systemen zijn gecontroleerd op hetzelfde bestand of gedrag.

---
id: infostealers-sessietokens-diefstal
title: Infostealers en gestolen sessietokens: hoe aanvallers MFA omzeilen
category: security
subcategory: dreigingen
description: Legt uit hoe infostealer-malware cookies en tokens buitmaakt en welke maatregelen dat beperken.
kind: concept
platform: Windows, Microsoft Entra ID
difficulty: gemiddeld
tech: [Microsoft Entra ID, Microsoft Graph PowerShell]
tags: [infostealer, sessiecookie, token diefstal, mfa omzeilen, sessies intrekken]
wp: [P2-K2-W2]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een infostealer is malware die in korte tijd gegevens verzamelt en doorstuurt: opgeslagen wachtwoorden, cookies, tokens, autofillgegevens en soms cryptowallets. Dit artikel legt uit waarom MFA dan niet genoeg is.

## Hoe het werkt

1. De gebruiker installeert gekraakte software, een valse update of voert een geplakt commando uit.
2. De malware leest de browserprofielen en tokencaches van die gebruiker.
3. Het pakket gaat naar de aanvaller en wordt vaak doorverkocht.
4. De aanvaller laadt de sessiecookie in een eigen browser. MFA is al uitgevoerd, dus de dienst vraagt er niet opnieuw om.

## Maatregelen

| Maatregel | Wat het beperkt |
|---|---|
| Conditional Access met compliant apparaat | Aanmelden en vernieuwen vanaf onbekende apparaten |
| Token protection (beperkt tot ondersteunde apps en platforms) | Hergebruik van een token op een ander apparaat |
| Kortere aanmeldfrequentie voor gevoelige apps | Levensduur van een gestolen sessie |
| Geen wachtwoorden opslaan in de browser op beheeraccounts | Buit bij besmetting |
| Geen privegebruik of onbeheerde apparaten voor beheerwerk | Besmetting buiten je zicht |
| EDR en blokkeren van onbekende software | De infectie zelf |

## Bij een vermoeden

De volgorde is belangrijk: eerst het apparaat, dan het account. Wijzig je het wachtwoord op de besmette computer, dan lekt het nieuwe ook.

1. Isoleer het apparaat.
2. Reset vanaf een schoon apparaat het wachtwoord.
3. Trek de sessies in.

```powershell
Connect-MgGraph -Scopes "User.RevokeSessions.All"
Revoke-MgUserSignInSession -UserId "gebruiker@contoso.nl"
```

4. Reeds uitgegeven toegangstokens kunnen nog korte tijd geldig blijven. Controleer de aanmeldlogboeken.
5. Meld ook af bij andere diensten die in de browser openstonden (VPN-portaal, SaaS, sociale media) en vervang API-sleutels die op het apparaat stonden.
6. Controleer de geregistreerde MFA-methoden: een aanvaller voegt soms een eigen methode toe.

## Controle achteraf

1. Er zijn na de intrekking geen aanmeldingen meer vanaf onbekende locaties of apparaten.
2. Alleen bekende MFA-methoden staan geregistreerd.
3. Het apparaat is opnieuw geïnstalleerd voordat het weer in gebruik gaat.

---
id: mfa-fatigue-push-bombing-number-matching
title: MFA-vermoeidheid (push bombing) herkennen en tegengaan met number matching
category: security
subcategory: identiteit en toegang
description: Hoe aanvallers gebruikers met pushmeldingen bestoken en hoe number matching en context dit stoppen.
kind: procedure
platform: Microsoft Entra ID
difficulty: gemiddeld
tech: [Microsoft Entra ID, Microsoft Authenticator]
tags: [mfa fatigue, push bombing, number matching, authenticator, verdachte aanmelding]
wp: [P2-K2-W2]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij push bombing heeft de aanvaller het wachtwoord al. Hij start steeds opnieuw een aanmelding tot de gebruiker uit ergernis of verwarring op goedkeuren drukt, soms na een nepbelletje van de zogenaamde helpdesk.

## Herkennen

- Meerdere MFA-verzoeken die de gebruiker niet zelf startte.
- In de aanmeldlogboeken veel mislukte pogingen met foutcode 500121 (sterke authenticatie niet voltooid), vaak vanaf onbekende locaties.
- Een geslaagde aanmelding direct na een reeks weigeringen.

## Verdediging

1. Number matching: de gebruiker moet het nummer van het aanmeldscherm in de app intypen. Wie het scherm van de aanvaller niet ziet, kan niet per ongeluk goedkeuren. In Microsoft Authenticator is dit voor pushmeldingen standaard afgedwongen.
2. Aanvullende context: toon de applicatienaam en de geografische locatie. Stel dit in via Entra-beheercentrum, Authentication methods, Policies, Microsoft Authenticator, tabblad Configure.
3. Schakel "Report suspicious activity" in bij de instellingen van Authentication methods, zodat een gebruiker een ongevraagd verzoek kan melden.
4. Vervang waar mogelijk push door phishingbestendige methoden (FIDO2-sleutel, passkey, Windows Hello for Business).
5. Beperk sms en telefonische goedkeuring.

Number matching helpt niet als de aanvaller de gebruiker overhaalt het nummer in te voeren dat hij doorbelt, of bij een phishingproxy die het nummer toont.

## Als het gebeurt

| Situatie | Actie |
|---|---|
| Alleen verzoeken, niets goedgekeurd | Wachtwoord resetten, want dat is bekend bij de aanvaller |
| Verzoek goedgekeurd | Reset, sessies intrekken, MFA-methoden controleren, activiteit onderzoeken |

Instructie voor gebruikers: keur nooit een verzoek goed dat je niet zelf start en noem nooit een nummer aan de telefoon. Meld het direct.

## Controle achteraf

1. Met een testaccount vraagt de pushmelding om een nummer en toont ze app en locatie.
2. Het testaccount kan een verzoek als verdacht melden en de melding is zichtbaar in de risicodetecties of logboeken.
3. Voor getroffen accounts zijn geen nieuwe ongevraagde verzoeken meer te zien.

---
id: adversary-in-the-middle-phishing
title: Adversary-in-the-middle-phishing: werking en verdediging
category: security
subcategory: dreigingen
description: Uitleg van phishingproxy's die wachtwoord en MFA-sessie onderscheppen en waarom phishingbestendige MFA helpt.
kind: concept
platform: Microsoft 365, Platformonafhankelijk
difficulty: gevorderd
tech: [Microsoft Entra ID, Exchange Online]
tags: [aitm, phishingproxy, sessiekaping, fido2, conditional access]
wp: [P2-K2-W2]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij adversary-in-the-middle (AiTM) staat een server van de aanvaller tussen de gebruiker en de echte aanmeldpagina. Dit artikel legt uit waarom codes en pushmeldingen dan tekortschieten.

## Werking

1. De gebruiker klikt op een link naar een domein van de aanvaller.
2. De proxy toont de echte aanmeldpagina door alle verkeer door te sturen.
3. Wachtwoord, code of pushbevestiging gaan via de proxy naar de echte dienst.
4. De dienst geeft een sessiecookie terug; de proxy bewaart die. De aanvaller is daarmee aangemeld.

TLS beschermt hier niet: de verbinding met het valse domein is zelf geldig versleuteld.

## Waarom phishingbestendige MFA helpt

FIDO2-sleutels, passkeys en Windows Hello for Business koppelen de ondertekening aan het echte domein. Op een ander domein levert de authenticator geen bruikbaar antwoord. Let op: zolang een zwakkere methode als terugvaloptie mag, kan de proxy de gebruiker daarheen leiden. Dwing de sterke methode daarom af met een authentication strength in Conditional Access.

## Aanvullende lagen

| Laag | Effect |
|---|---|
| Compliant of hybrid joined apparaat vereisen | De proxy is geen beheerd apparaat |
| Risicogebaseerde Conditional Access | Blokkeert verdachte aanmeldingen |
| Webfilter en nieuw-domeinfilter | Pagina niet bereikbaar |
| Meldknop in de mailclient | Snellere ontdekking |

## Sporen na misbruik

- Aanmelding vanaf een hostingprovider of vreemd land, kort na een geklikte link.
- Nieuwe MFA-methode op het account.
- Inboxregels die antwoorden verbergen of doorsturen.

```powershell
Connect-ExchangeOnline
Get-InboxRule -Mailbox "gebruiker@contoso.nl" |
  Select-Object Name, Enabled, ForwardTo, RedirectTo, DeleteMessage, MoveToFolder
```

Reset het wachtwoord, trek de sessies in, verwijder onbekende methoden en regels en zoek wie dezelfde mail nog meer ontving.

## Controle achteraf

1. Een testaccount met de sterke methode kan niet terugvallen op sms of een code.
2. Er zijn geen onbekende inboxregels, MFA-methoden of app-toestemmingen over.
3. Het valse domein is geblokkeerd en gemeld.

---
id: quishing-qr-code-phishing
title: QR-code-phishing (quishing) herkennen en beperken
category: security
subcategory: dreigingen
description: Waarom QR-codes in mails en op posters mailfilters omzeilen en hoe je gebruikers en systemen beschermt.
kind: procedure
platform: Platformonafhankelijk
difficulty: beginner
tech: [E-mailbeveiliging, Mobiel beheer]
tags: [quishing, qr code, phishing, awareness, mobiele telefoon]
wp: [P2-K2-W2]
status: general
source: Nationaal Cyber Security Centrum | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij quishing zit de phishinglink verstopt in een QR-code. De gebruiker scant die met de telefoon en komt op een valse aanmeld- of betaalpagina.

## Waarom het werkt

- De link staat in een afbeelding of bijlage. Een filter dat alleen tekstlinks controleert, ziet hem niet. Sommige filters herkennen inmiddels QR-codes, maar niet altijd.
- Het scannen verplaatst de gebruiker van de beheerde laptop naar een vaak onbeheerde telefoon, buiten webfilter en EDR.
- Het adres is op een klein scherm moeilijk te beoordelen.
- Op posters, parkeerautomaten of laadpalen wordt een sticker over de echte code geplakt.

## Signalen

| Signaal | Voorbeeld |
|---|---|
| Druk of dreiging | "Uw MFA verloopt vandaag" |
| Vreemde route | Een mail op de pc vraagt je met je telefoon in te loggen |
| Onbekend domein | Na het scannen verschijnt een verkort of afwijkend adres |
| Fysieke manipulatie | Sticker die los zit of over drukwerk heen ligt |

## Maatregelen

1. Leg gebruikers uit: bekijk het voorbeeldadres voordat je het opent en log niet in via een QR-code uit een mail.
2. Spreek af dat IT nooit per mail een QR-code stuurt om MFA te herstellen, en publiceer de echte route.
3. Controleer of je mailfiltering QR-codes uit afbeeldingen en bijlagen analyseert.
4. Eis voor bedrijfsapps een compliant apparaat of app-beveiligingsbeleid op mobiel.
5. Gebruik phishingbestendige MFA.
6. Controleer eigen posters en borden periodiek op overgeplakte codes.

## Na een melding

1. Scan de code niet op een werktelefoon; laat de analyse in een sandbox of met een decoder op een geïsoleerd systeem doen.
2. Zoek dezelfde mail in andere postvakken en verwijder die volgens procedure.
3. Heeft iemand gegevens ingevuld: wachtwoord resetten, sessies intrekken, aanmeldingen controleren.
4. Blokkeer het doeldomein in DNS- of webfilter, ook voor de telefoons op wifi.

## Controle achteraf

1. Een onschuldige testcode in een testmail wordt door filter en gebruikers behandeld zoals afgesproken.
2. Het gevonden domein is niet meer bereikbaar vanaf het bedrijfsnetwerk.
3. Meldingen komen via de meldknop of servicedesk binnen.

---
id: clickfix-nep-captcha-aanvallen
title: ClickFix en nep-CAPTCHA's: gebruikers die zelf malware uitvoeren
category: security
subcategory: dreigingen
description: Werking van aanvallen die gebruikers een commando laten plakken in Uitvoeren of PowerShell en hoe je dit blokkeert.
kind: procedure
platform: Windows
difficulty: gemiddeld
tech: [Windows, PowerShell, Group Policy]
tags: [clickfix, nep captcha, powershell, uitvoeren venster, social engineering]
wp: [P2-K2-W2]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een webpagina toont een nep-CAPTCHA of foutmelding met een "oplossing": druk Win+R, Ctrl+V, Enter. De pagina heeft ongemerkt een commando op het klembord gezet. De gebruiker start zelf de download van malware, vaak een infostealer.

## Herkennen

- Een controle of reparatie die vraagt toetscombinaties of een terminal te gebruiken. Een echte CAPTCHA doet dat nooit.
- In het Uitvoeren-venster ingevoerde opdrachten blijven vaak zichtbaar in de registry van de gebruiker.

```powershell
Get-ItemProperty "HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\RunMRU"
```

- Met Script Block Logging verschijnt de uitgevoerde PowerShell-code als event 4104.

```powershell
Get-WinEvent -FilterHashtable @{LogName='Microsoft-Windows-PowerShell/Operational'; Id=4104} -MaxEvents 50 |
  Where-Object Message -Match 'DownloadString|Invoke-WebRequest|Invoke-Expression|FromBase64String' |
  Format-List TimeCreated, Message
```

## Blokkeren

1. Zet voor gebruikers die het niet nodig hebben het Uitvoeren-venster uit: User Configuration, Administrative Templates, Start Menu and Taskbar, "Remove Run menu from Start Menu". Dit blokkeert ook Win+R, maar niet PowerShell of Terminal zelf.
2. Beperk PowerShell en scripthosts met AppLocker of App Control for Business. Het execution policy is geen beveiligingsgrens.
3. Zet Script Block Logging aan: Computer Configuration, Administrative Templates, Windows Components, Windows PowerShell, "Turn on PowerShell Script Block Logging".
4. Gebruik Attack Surface Reduction-regels van Defender, onder meer tegen versluierde scripts. Test eerst in auditmodus.
5. Houd webfiltering en SmartScreen actief en geef gebruikers geen lokale beheerrechten.
6. Vertel gebruikers: plak nooit een opdracht omdat een website dat vraagt.

## Als het is uitgevoerd

Isoleer het apparaat, bewaar de bovenstaande sporen en behandel opgeslagen wachtwoorden en browsersessies als gestolen. Reset vanaf een schoon apparaat en herinstalleer bij twijfel.

## Controle achteraf

1. Op een testaccount met het beleid doet Win+R niets (na opnieuw aanmelden).
2. Een onschuldig testcommando verschijnt als event 4104.
3. Geblokkeerde scripthosts geven in het AppLocker- of App Control-logboek een melding.

---
id: botnets-c2-beaconing-herkennen
title: Botnets en command-and-control-verkeer herkennen aan beaconing
category: security
subcategory: detectie en monitoring
description: Hoe besmette systemen regelmatig contact zoeken met een C2-server en hoe je dat patroon in logs ziet.
kind: troubleshooting
platform: Linux, Netwerk
difficulty: gevorderd
tech: [Zeek, Sysmon, DNS]
tags: [botnet, command and control, beaconing, netwerkmonitoring, jitter]
wp: [P2-K2-W2]
status: general
source: Zeek | https://zeek.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een botnet is een groep besmette systemen die een aanvaller op afstand aanstuurt, bijvoorbeeld voor spam of DDoS. Elk systeem haalt opdrachten op bij een command-and-control-server (C2). Dat regelmatige "even melden" heet beaconing.

## Kenmerken

| Kenmerk | Waar te zien |
|---|---|
| Vast interval, soms met kleine willekeurige afwijking (jitter) | Verbindings- of proxylog |
| Kleine, bijna gelijke hoeveelheden data | Flowgegevens |
| Doorlopend, ook buiten werktijd | Tijdlijn per host |
| Veel mislukte DNS-opzoekingen of willekeurig ogende namen | DNS-log |
| Zeldzaam of jong domein | Proxy en DNS |

## Zoeken in Zeek-logs

Dit berekent per bron en bestemming het gemiddelde interval en de variatiecoëfficiënt (cv). Een lage cv betekent opvallend regelmatig.

```bash
zeek-cut ts id.orig_h id.resp_h < conn.log |
  sort -k2,2 -k3,3 -k1,1n |
  awk '{k=$2" "$3; if(k in p){d=$1-p[k]; n[k]++; s[k]+=d; q[k]+=d*d} p[k]=$1}
       END{for(k in n){m=s[k]/n[k]; v=q[k]/n[k]-m*m; if(v<0)v=0
           if(n[k]>=20 && m>=10 && sqrt(v)/m<0.2)
             printf "%s n=%d interval=%.0fs cv=%.2f\n",k,n[k],m,sqrt(v)/m}}'
```

De drempels (20 verbindingen, 10 seconden, cv 0,2) zijn een startpunt. Veel jitter of lange pauzes ontsnappen hieraan.

## Beoordelen

1. Streep bekende oorzaken weg: updates, NTP, monitoringagents, telemetrie en cloudsync beaconen ook.
2. Zoek op de host welk proces de verbinding maakt, met Sysmon event 3 (netwerkverbinding) en 22 (DNS-query), als die aan staan.
3. Controleer of meer hosts dezelfde bestemming benaderen.
4. Isoleer de host en blokkeer de bestemming in firewall en DNS. Leg eerst de gegevens vast.

## Controle achteraf

1. Na blokkade zijn er geen geslaagde verbindingen meer naar de bestemming, ook niet vanaf andere hosts.
2. Geen enkele host schakelt over naar een nieuw domein met hetzelfde patroon.
3. Het veroorzakende proces en de persistentie zijn verwijderd of de host is opnieuw geïnstalleerd.

---
id: cryptojacking-herkennen-onderzoeken
title: Cryptojacking herkennen op servers en werkplekken
category: security
subcategory: dreigingen
description: Signalen van verborgen cryptomining zoals CPU-gebruik en mining-poolverkeer, en hoe je het opruimt.
kind: troubleshooting
platform: Windows, Linux
difficulty: gemiddeld
tech: [PowerShell, Linux]
tags: [cryptojacking, cryptominer, cpu gebruik, mining pool, persistentie]
wp: [P2-K2-W2]
status: general
source: Nationaal Cyber Security Centrum | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij cryptojacking mijnt een aanvaller cryptomunten op jouw hardware. Het is ook een waarschuwing: iemand kon code uitvoeren en kan meer gedaan hebben.

## Signalen

- Aanhoudend hoog CPU- of GPU-gebruik, luide ventilatoren, trage systemen of een hogere cloudrekening.
- Verbindingen naar mining pools, vaak met het stratum-protocol. Poortnummers verschillen, dus vertrouw niet alleen op de poort.
- Onbekende processen met namen die op systeemprocessen lijken.

## Onderzoeken op Windows

```powershell
Get-CimInstance Win32_PerfFormattedData_PerfProc_Process |
  Where-Object Name -NotIn '_Total','Idle' |
  Sort-Object PercentProcessorTime -Descending |
  Select-Object -First 5 Name, IDProcess, PercentProcessorTime

$id = 1234   # vervang door het verdachte proces-ID
Get-CimInstance Win32_Process -Filter "ProcessId=$id" | Select-Object ExecutablePath, CommandLine, ParentProcessId
Get-NetTCPConnection -OwningProcess $id | Select-Object RemoteAddress, RemotePort, State
Get-ScheduledTask | Where-Object TaskPath -NotLike '\Microsoft\*'
```

## Onderzoeken op Linux

```bash
ps -eo pid,ppid,user,%cpu,lstart,cmd --sort=-%cpu | head
sudo ss -tunp
sudo ls -l /proc/<pid>/exe
sudo crontab -l -u <gebruiker>
systemctl list-timers --all
cat /etc/ld.so.preload
```

Een uitvoerbaar bestand in /tmp of /dev/shm, of een exe-link met "(deleted)", is verdacht. Een rootkit kan processen verbergen; controleer daarom ook CPU-grafieken van hypervisor of cloudplatform.

## Opruimen

1. Isoleer het systeem en leg proces, pad, hash, verbindingen en persistentie vast.
2. Zoek de toegangsweg: ongepatchte applicatie, zwak SSH- of RDP-wachtwoord, gelekte cloudsleutel.
3. Stop het proces en verwijder de persistentie. Herstart een miner zich, dan is er nog een mechanisme.
4. Herinstalleer bij root- of beheerderstoegang, dicht de toegangsweg en vervang geheimen.

## Controle achteraf

1. CPU-gebruik is terug op het normale niveau, ook na een herstart.
2. Geen verbindingen meer naar de pooladressen in firewall- of DNS-logs.
3. De toegangsweg is aantoonbaar gesloten.

---
id: lolbins-living-off-the-land-windows
title: Living off the land: misbruik van ingebouwde Windows-tools (LOLBins) herkennen
category: security
subcategory: detectie en monitoring
description: Hoe aanvallers certutil, mshta, rundll32 en vergelijkbare tools misbruiken en hoe je dat detecteert.
kind: reference
platform: Windows
difficulty: gevorderd
tech: [Windows, PowerShell, Sysmon]
tags: [lolbins, certutil, mshta, rundll32, procesaudit]
wp: [P2-K2-W2]
status: general
source: LOLBAS-project | https://lolbas-project.github.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Living off the land betekent dat een aanvaller programma's gebruikt die al op Windows staan. Ze zijn door Microsoft ondertekend en vallen daardoor minder op. Je kunt ze meestal niet verwijderen; let op ongewoon gebruik.

## Verdachte patronen

| Tool | Normaal gebruik | Verdacht |
|---|---|---|
| certutil | Certificaatbeheer | Bestand ophalen van een URL of Base64 decoderen |
| mshta | HTML-applicaties uitvoeren | URL of scriptcode als argument |
| rundll32 | Functie uit een DLL starten | DLL uit Temp of AppData |
| regsvr32 | DLL registreren | Argument met URL of scrobj.dll |
| bitsadmin | Achtergrondoverdracht | Download naar een gebruikersmap |

Kijk altijd naar de combinatie van ouderproces, opdrachtregel, gebruiker en netwerkverkeer. Een Office-programma dat mshta start is vrijwel nooit legitiem.

## Logging aanzetten

Procesaanmaak levert event 4688 in het Security-logboek. De GUID hieronder is de subcategorie Process Creation en werkt ook op Nederlandstalige systemen.

```powershell
auditpol /set /subcategory:"{0CCE922B-69AE-11D9-BED3-505054503030}" /success:enable
```

Zet daarnaast de opdrachtregel aan: Computer Configuration, Administrative Templates, System, Audit Process Creation, "Include command line in process creation events". Sysmon event 1 geeft meer detail, waaronder hashes.

## Zoeken

```powershell
Get-WinEvent -FilterHashtable @{LogName='Security'; Id=4688} -MaxEvents 5000 |
  Where-Object { $_.Properties[5].Value -match '\\(certutil|mshta|rundll32|regsvr32|bitsadmin)\.exe$' } |
  Select-Object TimeCreated,
    @{n='Proces';e={$_.Properties[5].Value}},
    @{n='Opdracht';e={$_.Properties[8].Value}},
    @{n='Ouder';e={$_.Properties[13].Value}}
```

## Beperken

- AppLocker of App Control for Business voor tools die gebruikers niet nodig hebben.
- Uitgaand verkeer blokkeren, bijvoorbeeld voor mshta (herhaal voor de map SysWOW64).

```powershell
New-NetFirewallRule -DisplayName "Blokkeer mshta uitgaand" -Direction Outbound `
  -Program "$env:SystemRoot\System32\mshta.exe" -Action Block
```

## Controle achteraf

1. Een onschuldige test, zoals `certutil -?`, verschijnt in de zoekopdracht met opdrachtregel.
2. Beheerscripts werken nog; uitzonderingen zijn vastgelegd.
3. Alarmen gaan naar een persoon of systeem dat ze beoordeelt.

---
id: zero-day-n-day-exploit-levenscyclus
title: Zero-day, n-day en exploits: de levenscyclus van een kwetsbaarheid
category: security
subcategory: kwetsbaarheidsbeheer
description: Van ontdekking tot patch en massaal misbruik: wat de begrippen betekenen en wat dat voor beheer betekent.
kind: concept
platform: Platformonafhankelijk
difficulty: beginner
tech: [Patchbeheer, Kwetsbaarheidsbeheer]
tags: [zero day, n day, exploit, patchen, known exploited vulnerabilities]
wp: [P2-K2-W2]
status: general
source: CISA | https://www.cisa.gov/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met de juiste begrippen kun je inschatten hoe haast je hebt als er nieuws over een lek verschijnt.

## Begrippen

| Term | Betekenis |
|---|---|
| Kwetsbaarheid | Fout of zwakke instelling die misbruikt kan worden |
| Exploit | Code of methode die de kwetsbaarheid daadwerkelijk benut |
| Proof of concept | Demonstratie dat misbruik mogelijk is, soms openbaar |
| Zero-day | Misbruikt of bekend terwijl er nog geen patch is |
| N-day | Bekend en met patch, maar nog niet overal geïnstalleerd |

## Levenscyclus

1. De fout ontstaat in code of configuratie.
2. Iemand ontdekt haar: leverancier, onderzoeker of aanvaller.
3. Bij gecoördineerde bekendmaking krijgt de leverancier tijd voor een oplossing.
4. Publicatie van advisory en CVE-nummer, meestal met patch.
5. Aanvallers vergelijken de patch met de oude versie en bouwen exploits, soms binnen uren of dagen.
6. Massaal scannen en misbruik van achterblijvers.
7. Het lek blijft lang bestaan op vergeten of niet-ondersteunde systemen.

## Wat betekent dit voor beheer

| Situatie | Actie |
|---|---|
| Zero-day in gebruikt product | Workaround van de leverancier toepassen, bereikbaarheid beperken, extra monitoren |
| N-day die actief wordt misbruikt | Met spoed patchen, buiten het normale ritme |
| Patch voor een intern systeem zonder bekend misbruik | In de reguliere patchronde |
| Product zonder ondersteuning | Vervangen of isoleren |

Prioriteer niet alleen op de CVSS-score. Kijk ook of het systeem vanaf internet bereikbaar is, of het lek in de CISA-catalogus Known Exploited Vulnerabilities staat en wat de EPSS-score van FIRST zegt over de kans op misbruik in de komende 30 dagen.

Een patch verwijdert geen aanvaller die al binnen is. Was het systeem blootgesteld terwijl het lek werd misbruikt, onderzoek dan logs, nieuwe accounts en onbekende bestanden.

## Controleren wat geïnstalleerd is

```powershell
Get-HotFix | Sort-Object InstalledOn -Descending | Select-Object -First 10 HotFixID, InstalledOn
```

```bash
apt list --upgradable      # Debian en Ubuntu
dnf updateinfo list --security   # Fedora en RHEL-familie
```

## Controle achteraf

1. Een versiecontrole of nieuwe scan toont de herstelde versie op alle getroffen systemen.
2. Tijdelijke workarounds zijn bijgehouden en na de patch beoordeeld.
3. Uitzonderingen hebben een eigenaar en einddatum.
