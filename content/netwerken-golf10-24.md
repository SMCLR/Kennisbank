---
id: wifi-controller-cloud-standalone-vergelijken
title: Wifi-beheer: standalone, controller of cloudbeheer
category: netwerken
subcategory: Draadloos
description: Vergelijkt zelfstandige access points, een lokale controller en cloudbeheerde access points op beheer, roaming, afhankelijkheden, kosten en privacy.
kind: concept
platform: Platformonafhankelijk
difficulty: beginner
tech: [Netwerken, Wi-Fi, Beheer]
tags: [wlc, controller, cloudbeheer, standalone-ap, licentie, roaming, centraal-beheer, abonnement, wifi]
wp: [B1-K2-W2, P2-K1-W1]
status: general
source: Wi-Fi Alliance | https://www.wi-fi.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een beheermodel kiezen voor een nieuw of uitgebreid wifi-netwerk.

## De drie modellen

| | Standalone | Lokale controller | Cloudbeheer |
| --- | --- | --- | --- |
| Configuratie | Per access point | Centraal op de controller | Centraal via een webportaal |
| Geschikt voor | 1 tot 3 access points | Middelgroot tot groot, één of enkele locaties | Veel locaties, weinig lokale IT |
| Roaming en kanaalplanning | Beperkt | Centraal geregeld | Centraal geregeld |
| Bij uitval van beheer | n.v.t. | Afhankelijk van ontwerp: access points stoppen soms | Wifi blijft werken, beheer tijdelijk niet |
| Kosten | Laag | Controller en licenties | Jaarlijks abonnement per access point |

## Overwegingen

- **Cloudbeheer:** zeer handig voor organisaties met veel vestigingen. Let op: verloopt het abonnement, dan kun je bij sommige merken niets meer wijzigen of werkt de apparatuur zelfs niet meer. Controleer ook waar gegevens over gebruikers worden opgeslagen.
- **Lokale controller:** volledige controle, maar zelf zorgen voor redundantie en updates. Kies twee controllers of een virtuele controller met een failover-plan.
- **Standalone:** prima voor een kleine winkel, maar instellingen moeten handmatig gelijk worden gehouden.

## Controle achteraf

- Leg vast wat er gebeurt als het beheer (controller of cloud) niet bereikbaar is, en test dat eenmalig.
---
id: wifi-monitor-mode-capture-linux
title: Wifi-verkeer vastleggen in monitor mode op Linux
category: netwerken
subcategory: Analyse en monitoring
description: Laat zien hoe je een wifi-adapter op Linux in monitor mode zet, op een vast kanaal luistert en met tcpdump of Wireshark beheer- en dataframes vastlegt om verbindings- en roamingproblemen te onderzoeken.
kind: procedure
platform: Linux
difficulty: gevorderd
tech: [Netwerken, Wi-Fi, Linux, Wireshark]
tags: [monitor-mode, iw, wireshark, tcpdump, 802-11, beacon, deauth, radiotap, kanaal]
wp: [B1-K2-W1, P2-K2-W2]
status: general
source: Linux wireless documentatie | https://wireless.docs.kernel.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De wifi-uitwisseling zelf zien (verbinden, authenticeren, roamen, verbreken) in plaats van alleen het IP-verkeer.

## Voorwaarden

- Een wifi-adapter waarvan het stuurprogramma monitor mode ondersteunt.
- Alleen vastleggen op je eigen netwerk of met toestemming van de eigenaar.

## Instellen

```bash
iw list | grep -A 10 "Supported interface modes"
sudo ip link set wlan0 down
sudo iw dev wlan0 set type monitor
sudo ip link set wlan0 up
sudo iw dev wlan0 set channel 36
```

Zet NetworkManager voor deze adapter tijdelijk uit, anders zet hij de adapter terug:

```bash
sudo nmcli device set wlan0 managed no
```

## Vastleggen

```bash
sudo tcpdump -i wlan0 -w wifi.pcap
```

Of direct in Wireshark op `wlan0`.

## Handige Wireshark-filters

| Filter | Toont |
| --- | --- |
| `wlan.fc.type_subtype == 0x0008` | Beacons |
| `wlan.fc.type_subtype == 0x000c` | Deauthentication |
| `wlan.fc.type_subtype == 0x000b` | Authentication |
| `eapol` | De 4-way handshake |
| `wlan.addr == aa:bb:cc:dd:ee:ff` | Alles van of naar één apparaat |

Versleutelde data blijft onleesbaar zonder de sleutels; beheerframes zijn wel leesbaar.

## Terugzetten

```bash
sudo ip link set wlan0 down
sudo iw dev wlan0 set type managed
sudo ip link set wlan0 up
sudo nmcli device set wlan0 managed yes
```

## Controle achteraf

- In de capture zijn beacons van je eigen access point zichtbaar, en bij een testverbinding de authenticatie en de 4-way handshake.
---
id: eduroam-federatieve-wifi-toegang
title: eduroam: federatieve wifi-toegang voor onderwijs en onderzoek
category: netwerken
subcategory: Draadloze beveiliging
description: Legt uit hoe eduroam met 802.1X en een hiërarchie van RADIUS-servers gebruikers van de eigen instelling laat inloggen bij andere instellingen, en welke instellingen op het apparaat belangrijk zijn voor veilige verbinding.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, Wi-Fi, 802.1X, RADIUS]
tags: [eduroam, 802-1x, radius, federatie, realm, eap, servercertificaat, geteduroam, onderwijs]
wp: [B1-K2-W1, B1-K3-W1]
status: general
source: eduroam | https://eduroam.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen hoe studenten en medewerkers met hun eigen account op het wifi van andere scholen en universiteiten kunnen inloggen.

## Werking

1. De gebruiker logt in met `gebruiker@instelling.nl`.
2. Het access point stuurt het verzoek naar de RADIUS-server van de **bezochte** instelling.
3. Die ziet aan het deel na de `@` (de realm) dat de gebruiker niet van hen is en stuurt het door naar de nationale RADIUS-server.
4. Die stuurt het door naar de RADIUS-server van de **eigen** instelling, die het wachtwoord controleert.
5. Het antwoord gaat dezelfde weg terug. Het wachtwoord blijft versleuteld in de EAP-tunnel tussen apparaat en eigen instelling.

## Veilige configuratie van het apparaat

Het belangrijkste risico: een nep-access point met dezelfde naam dat wachtwoorden probeert te onderscheppen. Daarom moet het apparaat het **servercertificaat** van de eigen instelling controleren.

- Gebruik het officiële installatieprogramma of de app (zoals geteduroam) van de eigen instelling; die stelt de juiste certificaatcontrole in.
- Handmatig instellen zonder certificaatcontrole is onveilig.
- Gebruik als buitenste identiteit `anonymous@instelling.nl` waar dat wordt ondersteund, voor privacy.

## Controle achteraf

- Verbind bij een andere instelling en controleer dat het apparaat zonder certificaatwaarschuwing verbindt.
---
id: http2-http3-verschillen-netwerkbeheer
title: HTTP/1.1, HTTP/2 en HTTP/3: verschillen die er voor netwerkbeheer toe doen
category: netwerken
subcategory: Protocollen
description: Vergelijkt HTTP/1.1, HTTP/2 en HTTP/3 op verbindingen, multiplexing, transportprotocol en versleuteling, met de gevolgen voor firewalls, proxy's, load balancers en troubleshooting.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, HTTP, QUIC, TLS]
tags: [http-1-1, http2, http3, quic, multiplexing, alpn, udp-443, proxy, head-of-line-blocking]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: IETF RFC 9114 | https://datatracker.ietf.org/doc/html/rfc9114 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen welke HTTP-versie een browser gebruikt en wat dat betekent voor apparatuur in het netwerk.

## Vergelijking

| | HTTP/1.1 | HTTP/2 | HTTP/3 |
| --- | --- | --- | --- |
| Transport | TCP | TCP | QUIC over UDP |
| Verzoeken per verbinding | Eén tegelijk; browsers openen meerdere verbindingen | Vele tegelijk (multiplexing) | Vele tegelijk, onafhankelijk van elkaar |
| Formaat | Tekst | Binair | Binair |
| Versleuteling | Optioneel | In de praktijk altijd TLS | Altijd ingebouwd |
| Last van pakketverlies | Per verbinding | Eén verloren pakket houdt alle stromen op | Alleen de betreffende stroom wacht |

## Hoe een browser kiest

- HTTP/2 wordt tijdens de TLS-handshake afgesproken via **ALPN**.
- HTTP/3 wordt aangekondigd met een `Alt-Svc`-header of een DNS HTTPS-record. De browser probeert daarna QUIC op UDP 443.

## Gevolgen voor beheer

- **Firewalls en proxy's:** blokkeer je UDP 443, dan valt de browser terug op HTTP/2 over TCP. Dat wordt soms bewust gedaan om webfiltering te laten werken.
- **Inspectie:** QUIC is lastiger te inspecteren dan TLS over TCP.
- **Load balancers:** moeten HTTP/2 en HTTP/3 ondersteunen om de voordelen te benutten.

## Controleren

```bash
curl -sI --http2 https://www.example.nl/ | head -1
```

In de ontwikkelaarstools van de browser toont de kolom *Protocol* `h2` of `h3`.

## Controle achteraf

- Kun je uitleggen waarom HTTP/3 minder last heeft van pakketverlies dan HTTP/2?
---
id: websockets-door-proxy-en-load-balancer
title: WebSockets door proxy's en load balancers: upgrade, time-outs en sticky sessions
category: netwerken
subcategory: Protocollen
description: Legt uit hoe een WebSocket-verbinding via een HTTP-upgrade ontstaat, waarom proxy's en load balancers die soms verbreken (headers, time-outs) en hoe je dat oplost in bijvoorbeeld nginx.
kind: troubleshooting
platform: Linux, nginx
difficulty: gevorderd
tech: [Netwerken, HTTP, WebSocket, nginx]
tags: [websocket, upgrade-header, proxy, nginx, time-out, sticky-session, load-balancer, 101-switching-protocols, real-time]
wp: [B1-K2-W1, P2-K2-W2]
status: general
source: IETF RFC 6455 | https://datatracker.ietf.org/doc/html/rfc6455 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Real-time webtoepassingen (chat, dashboards, meldingen) laten werken achter een reverse proxy of load balancer.

## Hoe een WebSocket ontstaat

1. De browser stuurt een gewoon HTTP-verzoek met de headers `Upgrade: websocket` en `Connection: Upgrade`.
2. De server antwoordt met **101 Switching Protocols**.
3. Daarna blijft dezelfde TCP-verbinding open voor berichten in beide richtingen.

## Wat er misgaat

| Symptoom | Oorzaak |
| --- | --- |
| Verbinding mislukt direct (400 of 426) | Proxy stuurt de Upgrade-headers niet door |
| Verbinding valt na precies 60 seconden weg | Inactiviteitstime-out van proxy of load balancer |
| Verbinding valt willekeurig weg bij meerdere servers | Geen sticky sessions; vervolgverzoeken komen bij een andere server |

## Oplossing in nginx

```nginx
location /ws/ {
    proxy_pass http://app_backend;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_read_timeout 3600s;
}
```

- `proxy_http_version 1.1` is nodig; de upgrade werkt niet met HTTP/1.0.
- Laat de toepassing ook periodiek ping-berichten sturen, zodat de verbinding niet als inactief wordt gezien.

## Controle achteraf

- In de ontwikkelaarstools van de browser (tabblad Netwerk, filter WS) staat de verbinding met status 101 en blijft hij open.
---
id: ssh-tunnels-lokaal-remote-dynamisch
title: SSH-tunnels: lokale, remote en dynamische port forwarding
category: netwerken
subcategory: Beheer en remote access
description: Legt de drie soorten SSH-port forwarding uit met voorbeelden, zoals een database achter een jumphost bereiken of tijdelijk een SOCKS-proxy maken, en de beveiligingsaspecten ervan.
kind: command
platform: Linux, Windows, macOS
difficulty: gemiddeld
tech: [Netwerken, SSH, Beheer]
tags: [ssh-tunnel, port-forwarding, ssh-l, ssh-r, ssh-d, socks-proxy, jumphost, proxyjump, beveiliging]
wp: [B1-K2-W1, P2-K2-W2]
status: general
source: OpenSSH-handleiding | https://man.openbsd.org/ssh | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Veilig een dienst bereiken die niet direct toegankelijk is, via een SSH-verbinding.

## Lokale forwarding (-L)

Een poort op je eigen pc wordt via de SSH-server doorgestuurd naar een doel.

```bash
ssh -L 5433:db.intern:5432 beheer@jumphost.example.nl
```

Verbind daarna met `localhost:5433` om de database `db.intern:5432` te bereiken.

## Remote forwarding (-R)

Een poort op de SSH-server wordt teruggestuurd naar jouw kant.

```bash
ssh -R 8080:localhost:3000 beheer@server.example.nl
```

Op de server is `localhost:8080` nu jouw lokale poort 3000. Handig om tijdelijk iets te laten zien, maar ook een risico: zo kun je een gat naar binnen maken.

## Dynamische forwarding (-D)

Maakt een SOCKS-proxy op je eigen pc. Alles wat via die proxy gaat, komt naar buiten bij de SSH-server.

```bash
ssh -D 1080 beheer@jumphost.example.nl
```

## Via een jumphost

```bash
ssh -J beheer@jumphost.example.nl beheer@server.intern
```

Werkt ook in PowerShell met de ingebouwde OpenSSH-client.

## Beveiliging

- Tunnels omzeilen firewallregels. Beperk op SSH-servers wat mag met `AllowTcpForwarding` en `PermitOpen` in `sshd_config`.
- Gebruik sleutels in plaats van wachtwoorden en log wie welke tunnels opent.

## Controle achteraf

```bash
ss -tlnp | grep 5433
```

- De lokale poort luistert alleen op `127.0.0.1`, niet op alle interfaces.
