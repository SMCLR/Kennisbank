---
id: data-exfiltratie-dns-tunneling-detecteren
title: Data-exfiltratie herkennen: ongewone uploads, DNS-tunneling en cloudopslag
category: security
subcategory: detectie en monitoring
description: Welke signalen in netwerk-, DNS- en proxylogs wijzen op het wegsluizen van data en hoe je daar bruikbare alarmen van maakt.
kind: troubleshooting
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [SIEM, DNS, Proxy]
tags: [data exfiltratie, dns tunneling, proxylogs, cloudopslag, upload, alarmering, netflow]
wp: [P2-K2-W1, P2-K2-W2]
status: general
source: MITRE ATT&CK | https://attack.mitre.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gestolen data moet het netwerk uit. Dat gaat vaak via kanalen die toch al openstaan: HTTPS, DNS en cloudopslag. MITRE ATT&CK beschrijft dit onder meer als exfiltratie via een alternatief protocol (T1048) en via een webdienst (T1567). Je herkent het vooral aan afwijkingen in volume, bestemming en tijdstip.

## Signalen per logbron

| Logbron | Signaal | Mogelijk onschuldige verklaring |
| --- | --- | --- |
| Proxy of firewall | Veel meer verzonden dan ontvangen bytes naar één bestemming | Back-up, videovergadering |
| Proxy | Uploads naar opslagdiensten die de organisatie niet gebruikt | Privégebruik |
| DNS | Zeer lange, willekeurig ogende subdomeinen | CDN of beveiligingsproduct |
| DNS | Honderden unieke subdomeinen onder hetzelfde domein | Telemetrie |
| DNS | Opvallend veel TXT-queries van een werkstation | Mailserver of beheertool |
| NetFlow | Lange sessies of grote overdrachten buiten werktijd | Geplande synchronisatie |

## DNS-logs onderzoeken

Onderstaand voorbeeld werkt op een Zeek `dns.log` in tabformaat. Het telt unieke namen per client en domein. Het neemt de laatste twee labels als domein, dus bij suffixen zoals `co.uk` is de uitkomst te grof.

```bash safe
zeek-cut id.orig_h query < dns.log |
  sort -u |
  awk '{n=split($2,l,"."); if (n>2) c[$1" "l[n-1]"."l[n]]++}
       END {for (k in c) if (c[k]>100) print c[k], k}' |
  sort -rn
```

## Alarmen opbouwen

1. Meet twee tot vier weken wat per gebruiker en server normaal is.
2. Alarmeer op afwijking van die baseline, niet alleen op een vaste grens.
3. Combineer signalen: nieuwe bestemming plus groot uploadvolume weegt zwaarder.
4. Zet bekende back-up- en synchronisatiedoelen op een uitzonderingslijst met eigenaar.
5. Dwing af dat clients alleen de interne DNS-resolver kunnen gebruiken en blokkeer uitgaand poort 53 voor de rest, zodat elke query door je logging loopt. Tunneling via je eigen resolver blijft mogelijk, dus blijf die logs analyseren. Let ook op DNS-over-HTTPS, dat buiten je DNS-logs blijft.

> [!WAARSCHUWING] Proxylogs bevatten persoonsgegevens. Stem doel, toegang en bewaartermijn af met de privacyverantwoordelijke voordat je gebruikersgedrag onderzoekt.

## Controle achteraf

1. Upload in een testomgeving een groot bestand met dummydata en controleer of het alarm afgaat.
2. Controleer dat het alarm gebruiker, bron-IP, bestemming en volume toont.
3. Controleer dat een directe DNS-query naar een externe resolver wordt geblokkeerd.

---
id: threat-intelligence-soorten-bronnen
title: Threat intelligence: strategisch, tactisch en operationeel, en betrouwbare bronnen
category: security
subcategory: detectie en monitoring
description: De niveaus van dreigingsinformatie, bekende bronnen en een werkwijze die ook voor een kleine organisatie haalbaar is.
kind: concept
platform: Platformonafhankelijk
difficulty: beginner
tech: [Threat intelligence, MISP]
tags: [threat intelligence, dreigingsinformatie, IOC, TTP, TLP, NCSC, MISP]
wp: [P2-K2-W1]
status: general
source: NCSC | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Threat intelligence is informatie over dreigingen die zo is beoordeeld dat je er een besluit mee kunt nemen. Een lange lijst IP-adressen zonder context is alleen ruwe data.

## Drie niveaus

| Niveau | Vraag | Publiek | Voorbeeld |
| --- | --- | --- | --- |
| Strategisch | Welke dreigingen raken onze sector? | Directie | Jaarbeeld over ransomware |
| Tactisch | Hoe werken aanvallers (TTP's)? | Beheer en security | Phishing gevolgd door misbruik van legitieme beheertools |
| Operationeel | Wat speelt nu en wat moeten we doen? | Beheer en incidentteam | Actief misbruikte kwetsbaarheid in jullie VPN-product |

Technische indicatoren (IOC's) zoals hashes en domeinen worden soms als vierde, technisch niveau genoemd. Ze verouderen snel.

## Bekende bronnen

- NCSC: Nederlandse beveiligingsadviezen.
- CISA Known Exploited Vulnerabilities: kwetsbaarheden die aantoonbaar worden misbruikt.
- MITRE ATT&CK: naslag van aanvalstechnieken.
- abuse.ch (onder meer URLhaus en ThreatFox): feeds met schadelijke URL's en IOC's.
- MISP: open-source platform om indicatoren te delen.
- Advisories van je eigen leveranciers.

## Werkwijze voor een kleine organisatie

1. Maak een lijst van gebruikte producten met versies en een eigenaar.
2. Abonneer je op adviezen van NCSC en je leveranciers.
3. Plan wekelijks een kort moment en wijs een vaste persoon met vervanger aan.
4. Beoordeel per melding: gebruiken we dit, is het bereikbaar, wordt het misbruikt?
5. Leg de actie vast: patchen, mitigeren, monitoren of bewust niets doen.

## Delen met TLP

Het Traffic Light Protocol (TLP 2.0, beheerd door FIRST) geeft aan hoe ver je informatie mag delen:

| Label | Delen met |
| --- | --- |
| TLP:RED | Alleen de genoemde ontvangers |
| TLP:AMBER+STRICT | Binnen de eigen organisatie |
| TLP:AMBER | Eigen organisatie en haar klanten, op need-to-know |
| TLP:GREEN | Binnen de gemeenschap |
| TLP:CLEAR | Onbeperkt |

## Controle achteraf

1. Elke gebruikte bron heeft een eigenaar en levert aantoonbaar iets op.
2. Een recente advisory is terug te vinden met besluit en datum.
3. Automatisch ingelezen indicatoren hebben een vervaldatum, zodat oude IP-adressen niet eindeloos geblokkeerd blijven.

---
id: ueba-afwijkend-gebruikersgedrag
title: UEBA: afwijkend gebruikersgedrag detecteren met baselines
category: security
subcategory: detectie en monitoring
description: Hoe gedragsanalyse normaal gebruik vastlegt en afwijkingen in tijd, locatie en datavolume signaleert.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [UEBA, SIEM, Microsoft Sentinel]
tags: [UEBA, baseline, anomaliedetectie, insider threat, gestolen account, aanmeldingen, risicoscore]
wp: [P2-K2-W1]
status: general
source: Microsoft Learn Sentinel | https://learn.microsoft.com/en-us/azure/sentinel/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

User and Entity Behavior Analytics (UEBA) leert wat normaal is voor een gebruiker, apparaat of serviceaccount en meldt afwijkingen. Dat helpt bij misbruik met geldige inloggegevens, waar een vaste regel of virusscanner niets ziet.

## Hoe een baseline werkt

| Kenmerk | Normaal | Afwijking |
| --- | --- | --- |
| Aanmeldtijd | Werkdagen overdag | Zondagnacht |
| Locatie of netwerk | Kantoor en thuisprovider | Nieuw land of anonimiseringsdienst |
| Systemen | Eigen werkplek en fileserver | Eerste aanmelding op een databaseserver |
| Datavolume | Tientallen MB per dag | Enkele GB in een uur |

Vergelijk met de eigen geschiedenis en met vergelijkbare collega's. Een systeembeheerder die 's nachts werkt, valt anders op dan een medewerker van de administratie. Losse afwijkingen zijn zwak bewijs; producten tellen ze daarom op tot een risicoscore.

## Eenvoudige baseline in KQL

Dit voorbeeld voor Microsoft Sentinel zoekt geslaagde aanmeldingen van het afgelopen etmaal uit een land dat voor die gebruiker in de dertien dagen ervoor niet voorkwam. Het vereist dat de tabel `SigninLogs` wordt gevuld.

```text safe
let bekend = SigninLogs
    | where TimeGenerated between (ago(14d) .. ago(1d))
    | where ResultType == "0"
    | distinct UserPrincipalName, Location;
SigninLogs
| where TimeGenerated > ago(1d) and ResultType == "0"
| join kind=leftanti bekend on UserPrincipalName, Location
| project TimeGenerated, UserPrincipalName, Location, IPAddress, AppDisplayName
```

Nieuwe accounts hebben nog geen geschiedenis en verschijnen daarom altijd. Houd daar bij de beoordeling rekening mee.

## Aandachtspunten

- Een baseline heeft meerdere weken schone data nodig. Zit de aanvaller er al in, dan lijkt zijn gedrag normaal.
- Vakantie, functiewissel en nieuwe applicaties geven vals alarm.
- Gedragsmonitoring raakt privacy: leg doel en noodzaak vast en betrek de ondernemingsraad waar dat verplicht is.
- Neem serviceaccounts mee; hun patroon is voorspelbaar en afwijkingen vallen sterk op.

## Controle achteraf

1. Meld je met een testaccount aan op een ongewoon tijdstip of netwerk en controleer of dit zichtbaar wordt.
2. Controleer of een analist in de melding ziet waarom het gedrag afwijkt.
3. Beoordeel maandelijks het aandeel vals alarm en pas drempels aan.

---
id: windows-firewall-logboek-analyseren
title: Windows Firewall-logboek inschakelen en geblokkeerde verbindingen analyseren
category: security
subcategory: detectie en monitoring
description: Zet pfirewall.log aan op een werkstation, lees de velden en zoek patronen zoals poortscans en verdacht uitgaand verkeer.
kind: procedure
platform: Windows 10/11
difficulty: gemiddeld
tech: [Windows Defender Firewall, PowerShell]
tags: [pfirewall.log, firewalllog, poortscan, uitgaand verkeer, event 5157, detectie, netsh]
wp: [P2-K2-W1, P2-K2-W2]
status: general
source: Microsoft Learn | https://learn.microsoft.com/en-us/windows/security/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het firewallogboek staat standaard uit. Voor detectie wil je niet alleen weten waarom één applicatie faalt, maar ook of een bron veel poorten probeert of dat een werkstation vreemde verbindingen opbouwt.

## Inschakelen

Voer uit in een opdrachtprompt als administrator.

```text change admin
netsh advfirewall set allprofiles logging droppedconnections enable
netsh advfirewall set allprofiles logging allowedconnections enable
netsh advfirewall set allprofiles logging maxfilesize 16384
netsh advfirewall show allprofiles
```

Toegestane verbindingen loggen is nodig om geslaagd uitgaand verkeer te zien, maar vult het bestand snel. Zet het na het onderzoek weer uit of stuur de log door naar een centrale omgeving.

## Velden

Het bestand staat standaard in `%SystemRoot%\System32\LogFiles\Firewall\pfirewall.log`. De regel `#Fields:` bovenin geeft de volgorde.

| Veld | Betekenis |
| --- | --- |
| action | `ALLOW` of `DROP` |
| protocol | TCP, UDP of ICMP |
| src-ip, dst-ip | Bron en bestemming |
| dst-port | Doelpoort |
| path | `RECEIVE` of `SEND` |

## Patronen zoeken

Bronnen die veel verschillende poorten proberen:

```powershell safe admin
$log = "$env:SystemRoot\System32\LogFiles\Firewall\pfirewall.log"
$regels = Get-Content $log | Where-Object { $_ -match '^\d' } | ForEach-Object {
    $v = $_ -split ' '
    [pscustomobject]@{ Actie=$v[2]; Bron=$v[4]; Doel=$v[5]; Poort=$v[7]; Richting=$v[16] }
}
$regels | Where-Object Actie -eq 'DROP' | Group-Object Bron | ForEach-Object {
    [pscustomobject]@{ Bron=$_.Name; Poorten=($_.Group.Poort | Sort-Object -Unique).Count }
} | Sort-Object Poorten -Descending | Select-Object -First 10
```

Het script rekent op `path` als zeventiende veld (index 16). Controleer dat met de regel `#Fields:`, want nieuwere versies kunnen extra kolommen hebben.

Voor uitgaand verkeer groepeer je `$regels` met richting `SEND` op doeladres en poort. Let op poorten als 445 of 3389 richting onbekende adressen.

## Welk proces?

Het tekstlog is beperkt in procesinformatie. Met auditing van de subcategorie Filtering Platform Connection krijg je in het Security-logboek event 5157 (geblokkeerde verbinding) met de applicatienaam.

```text change admin
auditpol /set /subcategory:"Filtering Platform Connection" /failure:enable
```

Op een Nederlandstalige Windows is de naam van de subcategorie vertaald; zoek die op met `auditpol /list /subcategory:*`.

## Controle achteraf

1. Maak vanaf een testmachine verbinding met een gesloten poort en zoek de `DROP`-regel terug.
2. Controleer dat de wijzigingstijd van het logbestand recent is.
3. Zet tijdelijke logging van toegestaan verkeer en extra auditing weer uit.

---
id: greenbone-openvas-kwetsbaarheidsscan
title: Een kwetsbaarhedenscan uitvoeren met Greenbone OpenVAS
category: security
subcategory: kwetsbaarheidsbeheer
description: Installeer Greenbone in een lab, scan een testsysteem en beoordeel de bevindingen in het rapport.
kind: procedure
platform: Kali Linux
difficulty: gemiddeld
tech: [Greenbone, OpenVAS, Kali Linux]
tags: [openvas, greenbone, gvm, kwetsbaarheidsscan, CVSS, QoD, lab]
wp: [P2-K2-W1]
status: general
source: Greenbone Community Documentation | https://greenbone.github.io/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Greenbone Community Edition, met OpenVAS als scanmotor, controleert systemen op bekende kwetsbaarheden en zwakke configuraties. Je oefent hier met een eigen testmachine.

> [!WAARSCHUWING] Scan alleen systemen waarvoor je schriftelijke toestemming hebt. Een scan kan diensten verstoren en veroorzaakt beveiligingsalarmen.

## Installeren op Kali

```bash change admin
sudo apt update
sudo apt install gvm
sudo gvm-setup
sudo gvm-check-setup
sudo gvm-start
```

`gvm-setup` toont aan het einde het wachtwoord van de gebruiker `admin`; bewaar dat in een wachtwoordkluis. De webinterface luistert lokaal op `https://127.0.0.1:9392`. Het synchroniseren van de feeds duurt lang. Start pas met scannen als ze volledig zijn ingelezen, anders mis je bevindingen. Voor andere platforms biedt Greenbone onder meer containers aan.

## Scan instellen

1. Ga naar Configuration > Targets en maak een doel met het IP-adres van de testmachine.
2. Kies een poortlijst. Alle TCP-poorten is grondiger maar trager.
3. Controleer de Alive Test: een host die niet op ping reageert, wordt anders mogelijk overgeslagen.
4. Ga naar Scans > Tasks en maak een taak met dit doel en de scanconfiguratie Full and fast.
5. Start de taak en wacht tot de status Done is.

## Rapport lezen

| Onderdeel | Betekenis |
| --- | --- |
| Severity | CVSS-score van de bevinding |
| QoD | Quality of Detection: hoe betrouwbaar de vaststelling is |
| Solution | Aanbevolen update of maatregel |
| Host en poort | Waar het is gevonden |

Resultaten met een lage QoD worden standaard weggefilterd. Controleer belangrijke bevindingen handmatig: een versienummer in een banner zegt weinig als de distributie de fix heeft teruggezet (backport). Prioriteer niet alleen op CVSS, maar ook op bereikbaarheid, belang van het systeem en bekend misbruik.

## Controle achteraf

1. Het rapport bevat de testmachine met open poorten; een leeg rapport wijst vaak op een mislukte alive-test of onvolledige feeds.
2. Herstel een bevinding, scan opnieuw en controleer dat die verdwenen is.
3. Stop de diensten na het oefenen met `sudo gvm-stop`.

---
id: geauthenticeerd-ongeauthenticeerd-scannen
title: Geauthenticeerd versus ongeauthenticeerd scannen: dekking en valkuilen
category: security
subcategory: kwetsbaarheidsbeheer
description: Waarom scans met inloggegevens meer vinden, welke risico's een scanaccount geeft en hoe je dat veilig inricht.
kind: concept
platform: Windows en Linux
difficulty: gemiddeld
tech: [Vulnerability scanning, Greenbone, SSH, SMB]
tags: [authenticated scan, credentialed scan, scanaccount, dekking, least privilege, ssh key, SMB]
wp: [P2-K2-W1]
status: general
source: Greenbone Community Documentation | https://greenbone.github.io/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een ongeauthenticeerde scan bekijkt een systeem van buitenaf. Een geauthenticeerde scan logt in en leest geïnstalleerde pakketten, updates en instellingen uit.

## Vergelijking

| Aspect | Zonder inloggen | Met inloggen |
| --- | --- | --- |
| Ziet | Open poorten, banners, bereikbare diensten | Ook lokale software en configuratie |
| Ontbrekende patches | Vaak geschat | Veel nauwkeuriger |
| Clientsoftware (browser, PDF-lezer) | Meestal onzichtbaar | Zichtbaar |
| Risico | Weinig | Account is een aantrekkelijk doelwit |

Gebruik beide: de eerste toont wat een buitenstaander bereikt, de tweede wat er werkelijk mist.

## Risico's van het scanaccount

- De scanner bewaart de inloggegevens; wie de scanner overneemt, heeft toegang tot alle doelen.
- Een kwaadwillende host in het scanbereik kan de authenticatie proberen te onderscheppen of door te sturen (NTLM relay).
- Een account met domeinbeheerrechten maakt van één lek een domeinbreed incident.

## Inrichten

1. Gebruik een apart account per omgeving, nooit een persoonlijk account en nooit Domain Admins.
2. Windows: geef via GPO alleen lokale beheerrechten op de gescande systemen en weiger interactief en Extern bureaublad-aanmelden.
3. Linux: gebruik sleutelauthenticatie en beperk de sleutel tot het adres van de scanner.
4. Sta SMB en SSH alleen vanaf de scanner toe en alarmeer op gebruik van het account vanaf andere adressen.
5. Schakel het account buiten de scanvensters uit als dat haalbaar is.

Voorbeeld voor Linux:

```bash change
ssh-keygen -t rsa -b 4096 -m PEM -f ./scan_rsa
```

Zet de publieke sleutel op het doel in `authorized_keys` van het scanaccount, voorafgegaan door `from="10.0.0.5"` (vervang door het scanneradres). Beveilig de private sleutel met een wachtwoordzin en voer die samen met de sleutel in de scanner in. Sommige controles vragen verhoogde rechten; leg vast welke je toekent en waarom.

## Valkuilen

Een mislukte aanmelding valt weinig op: de scan loopt gewoon door en lijkt schoon. Op Windows kunnen UAC-beperkingen voor lokale accounts, een uitgeschakelde Remote Registry-service of de firewall de controles blokkeren.

## Controle achteraf

1. Controleer in het rapport per host dat de authenticatie is geslaagd.
2. Controleer in de logs van het doel dat de aanmelding vanaf de scanner kwam.
3. Test dat het account niet interactief kan aanmelden.

---
id: extern-aanvalsoppervlak-shodan-censys
title: Het externe aanvalsoppervlak bewaken met Shodan en Censys
category: security
subcategory: kwetsbaarheidsbeheer
description: Zoek op welke diensten en certificaten van je organisatie op internet zichtbaar zijn en spoor onverwachte blootstelling op.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Shodan, Censys]
tags: [attack surface, shodan, censys, certificate transparency, blootstelling, open poorten, asset inventaris]
wp: [P2-K2-W1]
status: general
source: Shodan | https://www.shodan.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Shodan en Censys scannen het internet doorlopend en maken de resultaten doorzoekbaar. Je ziet zo wat aanvallers kunnen vinden, zonder zelf te scannen: een vergeten testserver, een open RDP-poort of een beheerpagina.

## Voorbereiding

1. Verzamel je domeinnamen en publieke IP-reeksen, bijvoorbeeld uit contracten en DNS-beheer.
2. Maak een lijst van diensten die bewust publiek zijn, met eigenaar.
3. Vraag toestemming van de verantwoordelijke en onderzoek alleen eigen assets. Verbind niet met gevonden systemen van anderen.

## Zoeken met de Shodan-CLI

Zoeken met filters vraagt een account met voldoende rechten.

```bash safe
pip install shodan
shodan init <api-key>
shodan host 203.0.113.10
shodan search --fields ip_str,port,product 'net:203.0.113.0/24'
shodan search --fields ip_str,port,org 'ssl.cert.subject.cn:example.nl'
```

De adressen en domeinen zijn documentatievoorbeelden; vervang ze door je eigen gegevens.

## Censys

Zoek in de webinterface van Censys op je IP-adressen en domeinnaam. Het zoeken op certificaten levert vaak hostnamen op die niet in de inventaris staan. Publieke Certificate Transparency-logs zijn daarvoor een extra bron. De querysyntaxis van Censys verschilt van die van Shodan; raadpleeg de actuele documentatie.

## Beoordelen

| Bevinding | Actie |
| --- | --- |
| RDP, SMB of database publiek | Direct sluiten of achter VPN |
| Beheerinterface van firewall of NAS | Beperken tot beheernetwerk |
| Onbekende host in certificaten | Eigenaar zoeken, anders uitfaseren |
| Verlopen of onverwacht certificaat | Vernieuwen en herkomst controleren |
| Oud versienummer | Controleren en patchen |

## Doorlopend bewaken

Shodan biedt netwerkbewaking (Shodan Monitor) die meldt wanneer er in je reeksen iets nieuws verschijnt. Plan daarnaast maandelijks een vergelijking met de inventaris.

Gegevens uit zulke diensten kunnen verouderd zijn, en een lege uitkomst bewijst niet dat er niets openstaat. Bij gedeelde hosting of een CDN hoort een IP-adres niet per se bij jou.

## Controle achteraf

1. Elke gevonden dienst staat op de lijst met een eigenaar of heeft een herstelticket.
2. Controleer een gesloten poort direct vanaf een extern netwerk; de zoekdienst loopt achter.
3. De API-sleutel staat niet in scripts of versiebeheer.

---
id: cvd-beleid-security-txt
title: Coordinated vulnerability disclosure-beleid en security.txt publiceren
category: security
subcategory: beleid en governance
description: Bied onderzoekers een veilige manier om kwetsbaarheden te melden en leg het contactpunt vast in security.txt.
kind: procedure
platform: Webserver
difficulty: beginner
tech: [security.txt, nginx]
tags: [CVD, responsible disclosure, security.txt, RFC 9116, kwetsbaarheid melden, beleid, NCSC]
wp: [P2-K2-W2]
status: general
source: RFC 9116 | https://www.rfc-editor.org/rfc/rfc9116 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wie een lek in jouw systeem vindt, moet weten waar de melding heen kan en wat hij mag verwachten. Zonder die route blijft een melding liggen bij de algemene helpdesk of komt ze nooit binnen.

## Wat in het beleid hoort

| Onderwerp | Inhoud |
| --- | --- |
| Bereik | Welke domeinen en diensten wel en niet |
| Spelregels | Niet meer doen dan nodig, geen data kopiëren of wijzigen, geen denial of service of social engineering |
| Melden | Adres, gewenste informatie, versleuteling |
| Reactie | Termijn voor ontvangstbevestiging en terugkoppeling |
| Publicatie | Afstemming over moment en inhoud |
| Juridisch | Geen aangifte als de melder zich aan de regels houdt |

Laat de juridische tekst controleren; het beleid kan strafrechtelijk optreden door het Openbaar Ministerie niet uitsluiten. Het NCSC heeft een leidraad voor coordinated vulnerability disclosure.

## security.txt maken

Het bestand hoort op `/.well-known/security.txt` en wordt via HTTPS aangeboden. `Contact` en `Expires` zijn verplicht.

```text
Contact: mailto:security@example.nl
Expires: 2027-06-30T22:00:00Z
Preferred-Languages: nl, en
Policy: https://example.nl/cvd-beleid
Canonical: https://example.nl/.well-known/security.txt
```

Kies een vervaldatum minder dan een jaar vooruit en zet een herinnering in de agenda.

## Publiceren met nginx

Plaats dit binnen het `server`-blok van de HTTPS-site.

```nginx change
location = /.well-known/security.txt {
    alias /var/www/security/security.txt;
    default_type text/plain;
    charset utf-8;
}
```

```bash change admin
sudo nginx -t && sudo systemctl reload nginx
```

## Interne afhandeling

1. Richt een gedeelde mailbox in met minimaal twee lezers.
2. Registreer elke melding als ticket met eigenaar en prioriteit.
3. Bevestig de ontvangst, herstel, test en informeer de melder.
4. Beoordeel of er ook een datalek is dat gemeld moet worden.

## Controle achteraf

```bash safe
curl -i https://example.nl/.well-known/security.txt
```

1. De status is 200 en het type is `text/plain`.
2. `Expires` ligt in de toekomst.
3. Een testmail naar het contactadres komt aan bij de juiste personen.

---
id: wazuh-siem-xdr-lab
title: Wazuh als open-source SIEM en XDR in een lab
category: security
subcategory: detectie en monitoring
description: Installeer een Wazuh-server met agents in een lab en bekijk de eerste alerts en integriteitsmeldingen.
kind: procedure
platform: Ubuntu Server
difficulty: gemiddeld
tech: [Wazuh, Linux, Windows]
tags: [wazuh, SIEM, XDR, agent, file integrity monitoring, alerts, lab]
wp: [P2-K2-W1]
status: general
source: Wazuh Documentation | https://documentation.wazuh.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wazuh verzamelt via agents logs en systeeminformatie, past detectieregels toe en toont alerts in een dashboard. De server bestaat uit een manager, een indexer en een dashboard. In een lab mogen die samen op één virtuele machine.

## Server installeren

Gebruik een schone VM die voldoet aan de eisen in de Quickstart. Controleer daar ook het actuele versienummer in de URL; hieronder is dat 4.14.

```bash change admin
curl -sO https://packages.wazuh.com/4.14/wazuh-install.sh
sudo bash ./wazuh-install.sh -a
```

Aan het einde toont het script de aanmeldgegevens van het dashboard. Bewaar die in een wachtwoordkluis en open `https://<ip-van-de-server>`. Het certificaat is zelfondertekend, dus de browser waarschuwt.

## Agents toevoegen

1. Kies in het dashboard de optie om een nieuwe agent uit te rollen (Deploy new agent).
2. Selecteer het besturingssysteem en vul het adres van de server in.
3. Voer de gegenereerde opdrachten als beheerder uit op de client.
4. Sta vanaf de agents TCP 1514 (gegevens) en 1515 (aanmelding) naar de server toe.

Op de server zie je de gekoppelde agents ook zo:

```bash safe admin
sudo /var/ossec/bin/agent_control -l
```

Gebruik geen agentversie die nieuwer is dan de manager.

## Integriteitsbewaking testen

Voeg op een Linux-agent in `/var/ossec/etc/ossec.conf` binnen het blok `<syscheck>` een testmap toe:

```xml change admin
<directories check_all="yes" realtime="yes">/opt/fimtest</directories>
```

Maak de map, herstart de agent en genereer na de eerste controle een wijziging:

```bash change admin
sudo mkdir -p /opt/fimtest
sudo systemctl restart wazuh-agent
# wacht tot de eerste syscheck-scan in /var/ossec/logs/ossec.log klaar is
sudo touch /opt/fimtest/proef.txt
```

| Regel-ID | Betekenis |
| --- | --- |
| 554 | Bestand toegevoegd |
| 550 | Bestandsinhoud of eigenschappen gewijzigd |
| 553 | Bestand verwijderd |

## Eerste alerts bekijken

Filter in het dashboard op de agent en het ernstniveau van de regel. Enkele mislukte SSH-aanmeldingen op de testmachine leveren ook snel meldingen op. XDR-achtige reacties (Active Response) kunnen automatisch ingrijpen; test die pas als de detectie klopt, want een verkeerde regel kan je eigen beheeradres blokkeren.

## Controle achteraf

1. Alle agents hebben de status Active.
2. Het testbestand verschijnt als integriteitsmelding bij de juiste agent.
3. Na een herstart van de server komen er weer nieuwe gebeurtenissen binnen.

---
id: velociraptor-endpointonderzoek
title: Endpointonderzoek op schaal met Velociraptor
category: security
subcategory: incidentrespons
description: Verzamel tijdens een incident met Velociraptor dezelfde artefacten van veel endpoints tegelijk.
kind: procedure
platform: Windows, Linux en macOS
difficulty: gevorderd
tech: [Velociraptor, VQL]
tags: [velociraptor, DFIR, hunt, artefacten, VQL, triage, endpoint forensics]
wp: [P2-K2-W2]
status: general
source: Velociraptor Documentation | https://docs.velociraptor.app/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij een incident wil je snel weten welke systemen geraakt zijn. Velociraptor is een open-source tool waarmee een server aan clients vraagt om gericht bewijs te verzamelen, geschreven in de querytaal VQL.

## Lab opzetten

Voor een snelle proef start dit een server en één lokale client:

```text change admin
velociraptor.exe gui
```

Voor meerdere machines maak je een server- en clientconfiguratie:

```bash change
./velociraptor config generate -i
```

Start de server en clients volgens de documentatie met hun eigen configuratiebestand. Behandel `server.config.yaml` als geheim: het bevat private sleutels.

## Nuttige artefacten

| Artefact | Levert |
| --- | --- |
| `Generic.Client.Info` | Basisgegevens van het systeem |
| `Windows.System.Pslist` | Draaiende processen |
| `Windows.Network.Netstat` | Netwerkverbindingen |
| `Windows.Sysinternals.Autoruns` | Autostartpunten |
| `Windows.System.TaskScheduler` | Geplande taken |

Sommige artefacten gebruiken externe hulpprogramma's, zoals Autoruns. Regel vooraf dat die beschikbaar zijn.

## Een hunt uitvoeren

1. Test het artefact eerst op één client via Collected Artifacts.
2. Maak in de Hunt Manager een nieuwe hunt met een duidelijke omschrijving en incidentnummer.
3. Beperk de doelgroep met labels of besturingssysteem.
4. Stel resourcelimieten in en start de hunt.
5. Bekijk de resultaten in een notebook en exporteer wat je als bewijs bewaart.

Voorbeeld van een VQL-query voor een notebook of eigen artefact:

```text safe
SELECT Pid, Ppid, Name, CommandLine
FROM pslist()
WHERE Name =~ "powershell"
```

Offline systemen voeren de hunt uit zodra ze weer verbinding maken, zolang de hunt niet is verlopen of gestopt.

## Aandachtspunten

- De server kan alles op de clients opvragen en acties uitvoeren. Gebruik aparte accounts met beperkte rollen en houd de beheerpagina van internet.
- Verzamel alleen wat de onderzoeksvraag vraagt; bestanden kunnen persoonsgegevens bevatten.
- Een grote verzameling op honderden clients belast netwerk en opslag.

## Controle achteraf

1. Controleer in de hunt hoeveel clients klaar zijn, fouten gaven of ontbreken.
2. Leg artefact, tijdstip en uitvoerder vast in het incidentdossier.
3. Stop de hunt en verwijder na afsluiting de agents volgens afspraak.
