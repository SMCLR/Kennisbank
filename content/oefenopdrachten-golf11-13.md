---
id: oefen-lnx-smartctl
title: Oefenopdracht: Schijfgezondheid uitlezen met smartctl en afwijkende waarden verklaren
category: oefenopdrachten
subcategory: hardware
description: SMART-attributen worden gelezen en beoordeeld op tekenen van slijtage.
kind: template
platform: Linux
difficulty: gemiddeld
tech: [Linux, smartctl, smartmontools]
tags: [oefenopdracht, oefening, smart, smartctl, schijf, slijtage]
labs: [Linux-VM of fysieke machine met smartmontools; een virtuele schijf geeft vaak geen SMART-gegevens]
wp: [B1-K1-W2]
status: general
source: smartmontools | https://www.smartmontools.org/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je leest de SMART-gegevens van een schijf uit en beoordeelt welke waarden op slijtage of dreigend falen wijzen.

## De opdracht

1. Installeer het pakket: `sudo apt install smartmontools` (Debian/Ubuntu) of `sudo dnf install smartmontools` (RHEL-familie).
2. Zoek de schijfnaam: `lsblk -d -o NAME,SIZE,MODEL`.
3. Lees de identiteit en de algemene status uit:

```bash
sudo smartctl -i /dev/sda
sudo smartctl -H /dev/sda
```

4. Toon alle attributen: `sudo smartctl -A /dev/sda`. Bij een NVMe-schijf gebruik je `sudo smartctl -a /dev/nvme0`.
5. Zoek in de uitvoer deze waarden en noteer ze in een tabel:

| Gegeven | Betekenis |
|---|---|
| Reallocated_Sector_Ct | Aantal sectoren dat vervangen is door reservesectoren |
| Current_Pending_Sector | Sectoren die wachten op herallocatie na een leesfout |
| Offline_Uncorrectable | Sectoren die niet te herstellen waren |
| Power_On_Hours | Aantal bedrijfsuren |
| Percentage Used (NVMe) | Verbruikte levensduur van de schijf |

6. Start een korte zelftest, die geen gegevens wijzigt, en lees het resultaat na een paar minuten:

```bash
sudo smartctl -t short /dev/sda
sudo smartctl -l selftest /dev/sda
```

7. Schrijf op welke waarde je als eerste zou aanpakken als die niet nul was, en wat je dan doet.

## Beoordelingscriteria

- Je vindt de bovenstaande waarden zonder hulp terug in de uitvoer.
- Je legt uit dat een groeiend aantal herallocaties of pending sectors een reden is om een back-up te controleren en de schijf te vervangen.
- Je weet dat de status PASSED niet garandeert dat de schijf gezond is.
- Je geeft aan waarom een virtuele schijf meestal geen bruikbare SMART-gegevens levert.

## Controle achteraf

Het resultaat van `smartctl -l selftest` toont een regel met de korte zelftest en de status Completed without error, of een foutmelding die je in je notities hebt verklaard.

---
id: oefen-lnx-rsyslog-centraal
title: Oefenopdracht: Logs van een client doorsturen naar een centrale rsyslog-server
category: oefenopdrachten
subcategory: logging
description: Een client stuurt syslog naar een centrale server waar de meldingen terug te vinden zijn.
kind: template
platform: Linux
difficulty: gemiddeld
tech: [Linux, rsyslog, ufw]
tags: [oefenopdracht, oefening, rsyslog, syslog, logging, centraal]
labs: [Twee Linux-VM's in hetzelfde netwerk met rsyslog, bijvoorbeeld logserver 192.168.10.20 en client 192.168.10.30]
wp: [B1-K1-W2]
status: general
source: rsyslog | https://www.rsyslog.com/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je stelt een centrale logserver in, laat een client zijn logs doorsturen en toont aan dat de meldingen aankomen.

## De opdracht

1. Maak op de server het bestand `/etc/rsyslog.d/10-ontvangen.conf` met twee regels die een TCP-luisteraar op poort 514 starten:

```text
module(load="imtcp")
input(type="imtcp" port="514")
```

2. Herstart de service en controleer dat hij luistert:

```bash
sudo systemctl restart rsyslog
sudo ss -tlnp | grep 514
```

3. Sta alleen het clientnetwerk toe op de server (ufw):

```bash
sudo ufw allow from 192.168.10.0/24 to any port 514 proto tcp
```

4. Maak op de client het bestand `/etc/rsyslog.d/90-doorsturen.conf` met één regel. Twee at-tekens betekenen TCP:

```text
*.* @@192.168.10.20:514
```

5. Herstart rsyslog op de client en controleer de syntax met `rsyslogd -N1`.
6. Verstuur een testbericht vanaf de client:

```bash
logger -p local0.notice "Testbericht vanaf de client"
```

7. Zoek het bericht op de server: `sudo grep "Testbericht" /var/log/syslog` (Debian/Ubuntu) of in `/var/log/messages` (RHEL-familie).

## Beoordelingscriteria

- De server luistert op TCP-poort 514 en de firewallregel is beperkt tot het clientnetwerk.
- Het testbericht staat op de server en bevat de hostnaam van de client.
- Je legt uit waarom TCP betrouwbaarder is dan UDP voor logs.
- Je benoemt dat logs onderweg onversleuteld zijn zolang je geen TLS inricht.

## Controle achteraf

Stop rsyslog op de server, stuur een bericht vanaf de client en start de server weer. Noteer wat er met het bericht is gebeurd en hoe je dat in een productieomgeving zou opvangen.

---
id: oefen-net-mtu-df-ping
title: Oefenopdracht: Een MTU-probleem aantonen met ping en de don't-fragment-vlag
category: oefenopdrachten
subcategory: troubleshooting
description: Met oplopende pakketgroottes wordt de maximale MTU op een pad bepaald.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [ping, TCP/IP]
tags: [oefenopdracht, oefening, mtu, fragmentatie, ping, troubleshooting]
labs: [Een Windows- of Linux-client met toegang tot een doelhost of internet]
wp: [B1-K1-W2]
status: general
source: IETF | https://www.ietf.org/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je bepaalt de grootste pakketgrootte die zonder fragmentatie over een netwerkpad past en rekent die om naar de MTU.

## De opdracht

De MTU is de grootste IP-pakketgrootte. Bij een ping komt er 28 bytes aan headers bij de payload: 20 voor IPv4 en 8 voor ICMP. Een payload van 1472 bytes geeft dus een pakket van 1500 bytes.

1. Test met de don't-fragment-vlag en een payload van 1472 bytes:

```powershell
ping -f -l 1472 192.168.1.1
```

```bash
ping -M do -s 1472 -c 3 192.168.1.1
```

2. Verhoog de payload naar 1473 en kijk wat er gebeurt. Windows meldt dan dat het pakket gefragmenteerd moet worden terwijl de vlag DF staat. Linux meldt dat het bericht te lang is.
3. Test dezelfde reeks naar een externe host. Verlaag de payload in stappen van 10 totdat de ping slaagt en verfijn daarna in stappen van 1.
4. Noteer de grootste werkende payload en tel er 28 bij op. Dat is de pad-MTU.
5. Vul een tabel in:

| Payload | Pakketgrootte | Resultaat |
|---|---|---|
| 1472 | 1500 | |
| 1464 | 1492 | |
| 1400 | 1428 | |

6. Leg uit waarom een pad met bijvoorbeeld PPPoE of een tunnel een kleinere MTU kan hebben dan 1500.

## Beoordelingscriteria

- Je rekent de payload correct om naar de MTU met 28 bytes overhead.
- Je gebruikt de juiste optie voor het besturingssysteem: `-f -l` op Windows, `-M do -s` op Linux.
- Je legt uit dat een te grote MTU vaak tot haperende websites en trage overdrachten leidt terwijl een gewone ping slaagt.

## Controle achteraf

Verstuur een ping met de gevonden payload en de DF-vlag. Die moet slagen. Eén byte meer moet falen, anders is je meting niet precies.

---
id: oefen-net-iperf3
title: Oefenopdracht: Doorvoersnelheid tussen twee hosts meten met iperf3
category: oefenopdrachten
subcategory: meten
description: Bekabelde en draadloze doorvoer worden gemeten en vergeleken.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [iperf3]
tags: [oefenopdracht, oefening, iperf3, doorvoer, bandbreedte, wifi]
labs: [Twee computers met iperf3, één als server en één als client; liefst één bekabeld en één draadloos]
wp: [B1-K1-W2]
status: general
source: iperf3 | https://iperf.fr/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je meet met iperf3 de werkelijke doorvoer tussen twee hosts en vergelijkt een bekabelde met een draadloze verbinding.

## De opdracht

1. Start op host A de server. Die luistert standaard op TCP-poort 5201:

```text
iperf3 -s
```

2. Sta die poort tijdelijk toe in de firewall van host A, alleen vanaf het adres van host B.
3. Meet vanaf host B tien seconden naar host A:

```text
iperf3 -c 192.168.1.10 -t 10
```

4. Meet de andere richting met de optie `-R`, zodat de server verstuurt.
5. Meet met meerdere gelijktijdige verbindingen: `iperf3 -c 192.168.1.10 -P 4`.
6. Herhaal stap 3 tot en met 5 met host B bekabeld en daarna draadloos. Zet de uitkomsten in een tabel:

| Verbinding | Richting | Resultaat (Mbit/s) |
|---|---|---|
| Bekabeld | heen | |
| Bekabeld | terug | |
| Draadloos | heen | |
| Draadloos | terug | |

7. Noteer ook de kolom Retr (hertransmissies) en wat een hoog getal zegt over de kwaliteit van de verbinding.

## Beoordelingscriteria

- Je meet beide richtingen en noteert de uitkomsten per verbinding.
- Je legt uit waarom de gemeten snelheid lager is dan de snelheid die de netwerkkaart meldt.
- Je benoemt dat draadloze resultaten schommelen met afstand, kanaal en drukte, en dus meerdere keren gemeten moeten worden.
- Je sluit de server en verwijdert de tijdelijke firewallregel na afloop.

## Controle achteraf

Controleer dat `iperf3` niet meer luistert en dat de firewallregel voor poort 5201 weg is.

---
id: oefen-net-binair-hex
title: Oefenopdracht: IP- en MAC-adressen omrekenen tussen decimaal, binair en hexadecimaal
category: oefenopdrachten
subcategory: adressering
description: Adressen worden handmatig tussen talstelsels omgerekend en gecontroleerd.
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [Rekenmachine]
tags: [oefenopdracht, oefening, binair, hexadecimaal, ip-adres, mac-adres]
labs: [Papier of een rekenmachine met programmeurstand]
wp: [B1-K1-W2]
status: general
source: IEEE | https://www.ieee.org/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je rekent IPv4- en MAC-adressen met de hand om tussen decimaal, binair en hexadecimaal en controleert je antwoord.

## De opdracht

Een octet heeft acht bits met de waarden 128, 64, 32, 16, 8, 4, 2 en 1. Een hexadecimaal cijfer staat voor vier bits (een nibble).

1. Reken 192.168.10.57 om naar binair. Voorbeeld voor het eerste octet: 192 = 128 + 64 = 11000000.
2. Reken elk octet daarna om naar hexadecimaal door twee nibbles te vormen: 1100 is C en 0000 is 0, dus 192 is C0.
3. Vul de tabel in voor deze adressen:

| Decimaal | Binair | Hexadecimaal |
|---|---|---|
| 192.168.10.57 | | |
| 172.16.200.130 | | |
| 10.0.255.7 | | |

4. Reken het MAC-adres 00:1A:2B:3C:4D:5E per byte om naar binair en decimaal.
5. Kijk naar het eerste byte van een MAC-adres. Bit 0 (het minst significante) geeft aan of het een individueel of groepsadres is, bit 1 of het adres universeel of lokaal beheerd is. Bepaal dit voor 00:1A:2B:3C:4D:5E en voor 02:42:AC:11:00:02.
6. Controleer alle uitkomsten met een rekenmachine in programmeurstand of met PowerShell:

```powershell
[Convert]::ToString(192, 2).PadLeft(8, '0')
[Convert]::ToString(192, 16).ToUpper()
```

## Beoordelingscriteria

- Alle omrekeningen kloppen, onder andere 192.168.10.57 = C0.A8.0A.39.
- Je legt uit dat de eerste drie bytes van een MAC-adres de fabrikant (OUI) aanduiden.
- Je bepaalt dat 02:42:AC:11:00:02 een lokaal beheerd adres is, omdat bit 1 van het eerste byte op 1 staat.

## Controle achteraf

Reken drie uitkomsten terug van hexadecimaal naar decimaal. Je moet bij het oorspronkelijke adres uitkomen.

---
id: oefen-net-route-samenvatten
title: Oefenopdracht: Een samenvattingsroute berekenen voor aaneengesloten subnetten
category: oefenopdrachten
subcategory: adressering
description: Meerdere subnetten worden tot één zo klein mogelijke samenvattingsroute teruggebracht.
kind: template
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [CIDR, Routering]
tags: [oefenopdracht, oefening, samenvatten, cidr, routering, subnetten]
labs: [Papier of rekenmachine]
wp: [B1-K1-W2]
status: general
source: IETF | https://www.ietf.org/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je vervangt meerdere routes door één samenvattingsroute die precies de opgegeven subnetten dekt.

## De opdracht

Samenvatten werkt alleen als het aantal subnetten een macht van twee is en het eerste subnet op de juiste grens begint.

1. Gegeven zijn vier netwerken: 192.168.16.0/24, 192.168.17.0/24, 192.168.18.0/24 en 192.168.19.0/24. Schrijf het derde octet binair:

| Derde octet | Binair |
|---|---|
| 16 | 00010000 |
| 17 | 00010001 |
| 18 | 00010010 |
| 19 | 00010011 |

2. Zoek het aantal bits dat bij alle vier gelijk is. Hier zijn dat de eerste zes bits van het derde octet. Tel er de 16 bits van de eerste twee octetten bij op: 16 + 6 = 22.
3. Schrijf de samenvatting op: 192.168.16.0/22. Controleer het bereik: 192.168.16.0 tot en met 192.168.19.255.
4. Doe hetzelfde voor 10.1.8.0/24 tot en met 10.1.15.0/24 (acht netwerken).
5. Neem nu 192.168.18.0/24 tot en met 192.168.21.0/24. Probeer te samenvatten en leg uit waarom dit niet in één route past, omdat 18 geen veelvoud van 4 is. Geef de kleinste verzameling samenvattingsroutes die precies deze vier netwerken dekt.
6. Schrijf op wat er gebeurt als je een te grote samenvatting kiest, zoals 192.168.16.0/21 voor de vier netwerken uit stap 1.

## Beoordelingscriteria

- Stap 1 geeft 192.168.16.0/22 en stap 4 geeft 10.1.8.0/21.
- Stap 5 levert twee routes op, 192.168.18.0/23 en 192.168.20.0/23.
- Je legt uit dat een te ruime samenvatting adressen omvat die niet in dit netwerk liggen, wat tot verkeerd gerouteerd verkeer kan leiden.

## Controle achteraf

Controleer per samenvatting dat het eerste en laatste adres van het bereik overeenkomt met het eerste adres van het eerste subnet en het laatste adres van het laatste subnet.

---
id: oefen-net-soho-router
title: Oefenopdracht: Een SOHO-router inrichten met eigen SSID, beheerwachtwoord en port forwarding
category: oefenopdrachten
subcategory: kleine netwerken
description: Een thuis- of kantoorrouter wordt veilig basisgeconfigureerd met één doorverwijzing.
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [SOHO-router, Wi-Fi, NAT]
tags: [oefenopdracht, oefening, router, ssid, port-forwarding, soho]
labs: [Een SOHO-router (of router-simulator), een laptop, een testserver met een eenvoudige webpagina op 192.168.1.50]
wp: [B1-K1-W2]
status: general
source: Wi-Fi Alliance | https://www.wi-fi.org/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je richt een kleine router veilig in en maakt één dienst bereikbaar via port forwarding. De menunamen verschillen per merk, dus zoek de genoemde functies op in de beheerpagina van jouw router.

## De opdracht

1. Verbind met de router en open de beheerpagina via het standaardadres uit de handleiding.
2. Vervang het standaard beheerwachtwoord door een sterk wachtwoord uit je wachtwoordmanager. Noteer het niet in je verslag.
3. Controleer of er nieuwere firmware beschikbaar is en werk die bij.
4. Geef het wifi-netwerk een eigen SSID die geen persoonsgegevens of merk van de router bevat. Kies WPA2 of WPA3 met een lang wachtwoord en schakel WPS uit.
5. Geef de testserver een vast adres, via een DHCP-reservering op zijn MAC-adres of een statisch IP-adres buiten de DHCP-range.
6. Maak één port-forwardingregel:

| Veld | Waarde |
|---|---|
| Protocol | TCP |
| Externe poort | 8080 |
| Interne host | 192.168.1.50 |
| Interne poort | 80 |

7. Test de regel vanaf een apparaat buiten je netwerk, bijvoorbeeld via mobiele data: `http://<publiek-adres>:8080`. Vanaf het eigen netwerk werkt dit niet altijd.
8. Zet beheer vanaf internet uit als de router die optie biedt.

## Beoordelingscriteria

- Er is precies één doorverwijzing, naar het vaste adres van de server.
- Het standaard beheerwachtwoord is vervangen en WPS staat uit.
- Je legt uit dat elke open poort een aanvalsoppervlak vergroot en dat je niet-gebruikte regels verwijdert.

## Controle achteraf

Verwijder na de test de port-forwardingregel en controleer dat de pagina van buitenaf niet meer bereikbaar is.

---
id: oefen-net-wireshark-http
title: Oefenopdracht: Een onversleutelde HTTP-aanmelding terugvinden in een Wireshark-capture
category: oefenopdrachten
subcategory: analyse
description: De student toont aan waarom inloggen via HTTP zonder TLS onveilig is.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Wireshark, HTTP]
tags: [oefenopdracht, oefening, wireshark, http, inloggen, tls]
labs: [Eigen testomgeving met een webserver met inlogformulier over HTTP en een testaccount; gebruik nooit een echt account]
wp: [B1-K1-W2]
status: general
source: Wireshark | https://www.wireshark.org/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je laat in een capture zien dat gegevens die via HTTP worden verstuurd leesbaar zijn voor iedereen op het pad.

## De opdracht

> Waarschuwing: voer deze opdracht alleen uit in je eigen lab, met een testaccount en een wachtwoord dat nergens anders in gebruik is.

1. Start Wireshark op de client en kies de netwerkinterface. Gebruik als capturefilter `tcp port 80`.
2. Start de capture en log in op de testwebsite via `http://` met het testaccount. Vul als wachtwoord de waarde in die je voor dit lab hebt aangemaakt.
3. Stop de capture en pas dit weergavefilter toe:

```text
http.request.method == "POST"
```

4. Selecteer het POST-pakket en open de HTTP-details onder het tabblad met de packet details. Zoek de velden van het formulier.
5. Volg de hele sessie: kies Analyze, Follow, TCP Stream. Zoek de regel met de gebruikersnaam en het wachtwoord.
6. Herhaal de test met `https://`. Zoek in de capture met het filter `tls` en kijk of je de inhoud nog kunt lezen.
7. Beschrijf in je verslag wat je ziet, zonder het wachtwoord zelf over te nemen. Schrijf `<wachtwoord>`.

## Beoordelingscriteria

- Je vindt bij HTTP het POST-verzoek met de formuliervelden terug in leesbare tekst.
- Je toont aan dat de inhoud bij HTTPS niet leesbaar is.
- Je legt uit dat TLS de gegevens versleutelt, maar dat het IP-adres en de hostnaam van het doel nog zichtbaar zijn.
- Je geeft een advies: forceer HTTPS en zet HTTP op de server door naar HTTPS.

## Controle achteraf

Verwijder het opgeslagen capturebestand na afloop als het een testwachtwoord bevat, en wijzig het wachtwoord van het testaccount.

---
id: oefen-net-ap-plaatsing
title: Oefenopdracht: Aantal en plaatsing van access points bepalen voor een kantoorverdieping
category: oefenopdrachten
subcategory: draadloos
description: Op een plattegrond worden access points geplaatst op basis van dekking en gebruikers.
kind: template
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Wi-Fi, Access points]
tags: [oefenopdracht, oefening, access-point, dekking, capaciteit, wifi-ontwerp]
labs: [Plattegrond van een kantoorverdieping op papier of in een tekenprogramma]
wp: [B1-K1-W2]
status: general
source: Wi-Fi Alliance | https://www.wi-fi.org/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je bepaalt voor een kantoorverdieping hoeveel access points nodig zijn, waar ze komen en hoe je kanalen toewijst.

## De opdracht

Uitgangspunt: een verdieping van 40 bij 25 meter, 90 medewerkers die elk een laptop en een telefoon gebruiken, een vergaderzaal voor 20 personen en een betonnen liftschacht in het midden. Gebruik voor de berekening deze aannames en noem ze in je verslag:

| Aanname | Waarde |
|---|---|
| Bereik per access point bij kantoorwanden | straal van ongeveer 12 meter |
| Maximaal aantal actieve apparaten per access point | 30 |
| Minimale signaalsterkte op elke werkplek | -67 dBm |

1. Bereken het aantal apparaten: 90 × 2 = 180. Deel door 30 en rond naar boven af: 6 access points voor de capaciteit.
2. Bereken de dekking: de oppervlakte is 1000 m². Een cirkel met straal 12 m is circa 450 m². Bepaal hoeveel access points je minimaal voor dekking nodig hebt en vergelijk dat met stap 1. Het hoogste getal wint.
3. Teken de access points op de plattegrond. Plaats ze in de gang of het plafond van de werkruimtes, niet in de liftschacht en niet vlak naast elkaar. Geef de vergaderzaal een eigen access point.
4. Wijs kanalen toe in de 5 GHz-band zodat naburige access points verschillende kanalen gebruiken. Gebruik op 2,4 GHz alleen de kanalen 1, 6 en 11 als je die band aanzet.
5. Beschrijf hoe je je ontwerp na installatie controleert met een site survey of de signaalmeting van een laptop.

## Beoordelingscriteria

- Je noemt je aannames en laat de berekening zien.
- Je onderbouwt dat capaciteit en dekking allebei een minimum geven.
- Je legt uit dat een access point op maximale zendkracht en veel access points dicht bij elkaar interferentie veroorzaken.

## Controle achteraf

Controleer op de plattegrond dat elke werkplek binnen het bereik van minstens één access point ligt en dat geen twee naburige access points hetzelfde kanaal gebruiken.

---
id: oefen-net-dig-trace
title: Oefenopdracht: De weg van een DNS-query volgen met dig +trace
category: oefenopdrachten
subcategory: dns
description: De resolutie wordt gevolgd van rootserver tot gezaghebbende nameserver.
kind: template
platform: Linux
difficulty: gemiddeld
tech: [dig, DNS]
tags: [oefenopdracht, oefening, dig, dns, trace, nameserver]
labs: [Linux-VM met dig (pakket dnsutils of bind-utils) en internettoegang, of Windows met WSL]
wp: [B1-K1-W2]
status: general
source: ISC BIND | https://www.isc.org/bind/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je volgt stap voor stap hoe een naam wordt opgelost, van de rootservers via de TLD-servers naar de gezaghebbende nameserver.

## De opdracht

1. Installeer dig: `sudo apt install dnsutils` (Debian/Ubuntu) of `sudo dnf install bind-utils` (RHEL-familie).
2. Voer de trace uit voor een domein, bijvoorbeeld example.com:

```bash
dig +trace example.com
```

3. Lees de uitvoer van boven naar beneden en vul de tabel in:

| Niveau | Wat zie je | Voorbeeld |
|---|---|---|
| Root | Lijst met NS-records voor de punt | a.root-servers.net |
| TLD | NS-records voor het .com-domein | |
| Gezaghebbend | NS-records van het domein zelf | |
| Antwoord | Het A-record met TTL | |

4. Noteer bij elke stap welke server het antwoord gaf (zie de regel met `from server` onderaan elk blok).
5. Vergelijk met een gewone vraag aan je resolver:

```bash
dig example.com A
```

Kijk naar het veld `ANSWER` en de vlag `ra`, en naar de TTL die tussen herhalingen afneemt.
6. Vraag het antwoord direct aan een gezaghebbende server die in je trace stond: `dig @<nameserver> example.com A +norecurse`. Let op de vlag `aa`.
7. Leg in drie zinnen uit waarom een trace niet via je eigen resolver loopt en waarom je cache dan niets bepaalt.

## Beoordelingscriteria

- Je herkent de drie niveaus root, TLD en gezaghebbend in de uitvoer.
- Je vindt de vlag `aa` terug bij het antwoord van de gezaghebbende server.
- Je legt uit dat `+trace` bij verkeerde delegatie laat zien op welk niveau de keten stukloopt.

## Controle achteraf

Voer de trace opnieuw uit voor een domein waar je zelf het beheer over hebt of een tweede voorbeeld, en controleer dat je dezelfde drie niveaus kunt aanwijzen.
