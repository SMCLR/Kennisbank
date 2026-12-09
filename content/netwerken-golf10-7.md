---
id: linux-iptables-naar-nftables-migreren
title: Van iptables naar nftables migreren met iptables-translate
category: netwerken
subcategory: Firewall
description: Legt uit hoe je bestaande iptables-regels vertaalt naar nftables met iptables-restore-translate, hoe je ziet welke backend actief is en hoe je de migratie zonder onderbreking uitvoert.
kind: procedure
platform: Linux
difficulty: gevorderd
tech: [Netwerken, Linux, iptables, nftables, Firewall]
tags: [iptables, nftables, migratie, iptables-translate, iptables-restore-translate, iptables-nft, iptables-legacy, firewall, linux]
wp: [B1-K2-W2, P2-K2-W2]
status: general
source: Linux man-pages | https://man7.org/linux/man-pages/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een oudere server met iptables-regels overzetten naar nftables, zonder dat er regels verloren gaan.

## Welke backend draait er

```bash
iptables -V
```

- `(nf_tables)`: het iptables-commando schrijft al naar nftables onder water (iptables-nft).
- `(legacy)`: de oude iptables-kernelcode wordt gebruikt.

## Stappen

1. Bewaar de huidige regels:

```bash
sudo iptables-save  > ~/regels.v4
sudo ip6tables-save > ~/regels.v6
```

2. Vertaal naar nftables-syntax:

```bash
iptables-restore-translate  -f ~/regels.v4 > ~/regels-v4.nft
ip6tables-restore-translate -f ~/regels.v6 > ~/regels-v6.nft
```

Eén losse regel vertalen kan ook:

```bash
iptables-translate -A INPUT -p tcp --dport 22 -j ACCEPT
# nft add rule ip filter INPUT tcp dport 22 counter accept
```

3. Lees de uitvoer na. Regels die niet te vertalen zijn, staan erin als commentaar met `#`. Die moet je handmatig herschrijven.
4. Voeg de IPv4- en IPv6-regels bij voorkeur samen in één `table inet` in `/etc/nftables.conf`.
5. Controleer met `sudo nft -c -f /etc/nftables.conf`, laad de regels en schakel de oude iptables-dienst uit.

## Let op

- Gebruik niet tegelijk iptables-legacy en nftables-regels: beide worden toegepast en de volgorde is lastig te voorspellen.
- Programma's als Docker en fail2ban maken zelf regels. Controleer of zij de nieuwe backend ondersteunen.

## Controle achteraf

- Vergelijk het gedrag: test dezelfde poorten van buitenaf als voor de migratie.
- Controleer met `sudo nft list ruleset` dat er geen dubbele tabellen van iptables-nft zijn achtergebleven.
---
id: linux-policy-routing-ip-rule-meerdere-tabellen
title: Policy routing op Linux met ip rule en meerdere routetabellen
category: netwerken
subcategory: Linux als router
description: Legt uit hoe je op Linux verkeer op basis van bronadres via een tweede internetverbinding stuurt met een eigen routetabel en ip rule, en hoe je dat controleert met ip route get.
kind: procedure
platform: Linux
difficulty: gevorderd
tech: [Netwerken, Linux, Routing, iproute2]
tags: [policy-routing, ip-rule, routetabel, rt-tables, multihoming, bronadres, ip-route-get, linux-router, twee-isps]
wp: [B1-K2-W2, P2-K2-W1]
status: general
source: Linux man-pages | https://man7.org/linux/man-pages/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een server met twee netwerkkaarten in twee verschillende netwerken laten antwoorden via dezelfde kaart waarop het verzoek binnenkwam. Zonder policy routing gaat al het antwoordverkeer via de ene standaardroute, wat vaak tot verbroken verbindingen leidt.

## Situatie

- `eth0`: 192.0.2.10/24, gateway 192.0.2.1 (standaardroute, tabel `main`)
- `eth1`: 203.0.113.10/24, gateway 203.0.113.1 (tweede verbinding)

## Stappen

1. Geef de tweede tabel een naam (optioneel; een nummer werkt ook):

```bash
echo "100 isp2" | sudo tee -a /etc/iproute2/rt_tables
```

Op sommige nieuwere distributies staat dit bestand in `/usr/share/iproute2/`. Je kunt dan ook gewoon `table 100` gebruiken.

2. Vul de tabel en voeg een regel toe:

```bash
sudo ip route add 203.0.113.0/24 dev eth1 src 203.0.113.10 table isp2
sudo ip route add default via 203.0.113.1 dev eth1 table isp2
sudo ip rule add from 203.0.113.10 table isp2 priority 100
```

## Controleren

```bash
ip rule show
ip route show table isp2
ip route get 8.8.8.8 from 203.0.113.10
```

`ip route get` laat zien welke route en interface de kernel voor dat bronadres zou kiezen.

## Blijvend maken

Commando's met `ip` verdwijnen na een herstart. Leg ze vast in de netwerkconfiguratie, bijvoorbeeld met `routing-policy` in Netplan of `[RoutingPolicyRule]` in systemd-networkd.

## Controle achteraf

- Maak een verbinding naar 203.0.113.10 van buitenaf en controleer met `tcpdump -i eth1` dat het antwoord ook via `eth1` vertrekt.
- Zet `rp_filter` op `2` (loose) als strikte controle geldig verkeer laat vallen.
---
id: linux-conntrack-tabel-bekijken-vol
title: Linux conntrack-tabel bekijken en "table full, dropping packet" oplossen
category: netwerken
subcategory: Linux als router
description: Legt uit wat de connection tracking-tabel van Linux doet, hoe je de vulling en losse verbindingen bekijkt met conntrack en sysctl, en wat je doet als de tabel vol raakt.
kind: troubleshooting
platform: Linux
difficulty: gevorderd
tech: [Netwerken, Linux, Netfilter, NAT, Firewall]
tags: [conntrack, nf-conntrack, table-full, connection-tracking, nat, stateful, sysctl, nf-conntrack-max, linux-router]
wp: [B1-K2-W1, P2-K2-W2]
status: general
source: Linux man-pages | https://man7.org/linux/man-pages/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Linux-router of -firewall die bij drukte willekeurig pakketten laat vallen onderzoeken op een volle connection tracking-tabel.

## Wat conntrack is

Voor stateful firewalling en NAT houdt de kernel elke verbinding bij. Die tabel heeft een maximale grootte. Is hij vol, dan worden nieuwe verbindingen weggegooid.

## Symptoom

```bash
sudo dmesg -T | grep -i conntrack
# nf_conntrack: table full, dropping packet
```

## Vulling bekijken

```bash
sysctl net.netfilter.nf_conntrack_count
sysctl net.netfilter.nf_conntrack_max
sudo conntrack -C
sudo conntrack -L | head -n 20
```

Installeer zo nodig het pakket `conntrack` (conntrack-tools).

## Wie vult de tabel

```bash
sudo conntrack -L 2>/dev/null | awk '{for(i=1;i<=NF;i++) if($i ~ /^src=/){print $i; break}}' |
  sort | uniq -c | sort -rn | head
```

Eén bronadres met tienduizenden verbindingen wijst op een scan, een aanval of een foutief werkende applicatie.

## Maatregelen

1. Pak de bron aan (blokkeer de scanner, repareer de applicatie).
2. Vergroot het maximum als de belasting echt legitiem is:

```bash
sudo sysctl -w net.netfilter.nf_conntrack_max=262144
echo "net.netfilter.nf_conntrack_max=262144" | sudo tee /etc/sysctl.d/90-conntrack.conf
```

Elke vermelding kost geheugen; verhoog in stappen en houd het geheugengebruik in de gaten.

## Controle achteraf

- Volg `nf_conntrack_count` tijdens een drukke periode.
- Controleer dat er geen nieuwe meldingen `table full` in `dmesg` verschijnen.
---
id: linux-ethtool-link-offload-statistieken
title: ethtool: linkstatus, snelheid, fouttellers en offloads van een Linux-netwerkkaart
category: netwerken
subcategory: Linux netwerkconfiguratie
description: Laat zien hoe je met ethtool de linksnelheid, duplex en auto-negotiation controleert, fouttellers en offloads uitleest, het stuurprogramma bekijkt en een poort laat knipperen om hem fysiek te vinden.
kind: command
platform: Linux
difficulty: gemiddeld
tech: [Netwerken, Linux, Ethernet]
tags: [ethtool, linksnelheid, duplex, autonegotiation, fouttellers, offload, driver, poort-identificeren, netwerkkaart]
wp: [B1-K2-W1, P2-K2-W2]
status: general
source: Linux man-pages | https://man7.org/linux/man-pages/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De fysieke kant van een netwerkverbinding op een Linux-server controleren voordat je hoger in de lagen gaat zoeken.

## Commando's

```bash
sudo ethtool enp1s0
sudo ethtool -i enp1s0
sudo ethtool -S enp1s0 | grep -iE "err|drop|crc|miss"
sudo ethtool -k enp1s0 | grep -E "segmentation|checksum|receive-offload"
sudo ethtool -p enp1s0 10
```

| Commando | Wat je ziet |
| --- | --- |
| `ethtool <if>` | Speed, Duplex, Auto-negotiation, Link detected |
| `-i` | Stuurprogramma, versie, firmware |
| `-S` | Fouttellers van de kaart (namen verschillen per driver) |
| `-k` | Offloads zoals TSO, GSO, GRO en checksum offload |
| `-p <if> 10` | Laat de poort-LED 10 seconden knipperen |

Met `-p` vind je in een volle serverkast snel welke fysieke poort bij `enp1s0` hoort.

## Interpretatie

- `Speed: 100Mb/s` op een gigabitkaart: vaak een kabel met een kapotte ader of een slechte patch.
- Oplopende CRC-fouten: kabel, connector of SFP. Vervang eerst de goedkoopste component.
- In een packet capture lijken pakketten soms te groot of met verkeerde checksums: dat komt door offloads op de eigen machine en is meestal geen fout.

## Let op

Speed en duplex met `ethtool -s` vast instellen terwijl de switch op auto staat geeft een duplex-mismatch. Laat beide kanten op auto staan, tenzij de documentatie iets anders vraagt.

## Controle achteraf

- Na het vervangen van een kabel: `ethtool` toont de verwachte snelheid en `-S` laat geen nieuwe fouten oplopen.
---
id: linux-tcpdump-remote-live-wireshark-ssh
title: Live meekijken met tcpdump op een server via SSH in Wireshark
category: netwerken
subcategory: Packetanalyse
description: Legt uit hoe je tcpdump op een externe Linux-server start en de uitvoer via SSH live in de Wireshark-interface op je werkplek bekijkt, zonder het eigen SSH-verkeer mee te vangen.
kind: procedure
platform: Linux-server met Windows- of Linux-werkplek
difficulty: gevorderd
tech: [Netwerken, Linux, tcpdump, Wireshark, SSH]
tags: [tcpdump, wireshark, ssh, remote-capture, live-capture, pcap, pipe, packet-capture, server]
wp: [B1-K2-W1, P2-K2-W2]
status: general
source: Linux man-pages | https://man7.org/linux/man-pages/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Verkeer op een server zonder grafische omgeving analyseren met alle mogelijkheden van Wireshark, terwijl het gebeurt.

## Werking

`tcpdump` schrijft de pakketten naar standaarduitvoer (`-w -`). SSH stuurt die stroom naar je werkplek, waar Wireshark ze leest van standaardinvoer (`-i -`).

## Vanaf een Linux-werkplek

```bash
ssh beheer@srv01 "sudo tcpdump -i eth0 -U -s 0 -w - 'not port 22'" | wireshark -k -i -
```

## Vanaf een Windows-werkplek (PowerShell)

```powershell
ssh beheer@srv01 "sudo tcpdump -i eth0 -U -s 0 -w - 'not port 22'" |
  & "C:\Program Files\Wireshark\Wireshark.exe" -k -i -
```

- `-U` schrijft elk pakket direct door, zodat je live meekijkt.
- `'not port 22'` voorkomt dat je je eigen SSH-sessie vastlegt, wat anders een eindeloze stroom geeft.
- `sudo` moet zonder wachtwoordvraag werken voor tcpdump, anders blokkeert de opdracht.

## Alternatief: eerst opslaan

```bash
sudo tcpdump -i eth0 -s 0 -w /tmp/capture.pcap 'host 192.0.2.50 and port 443'
scp beheer@srv01:/tmp/capture.pcap .
```

## Let op

- Een capture bevat mogelijk vertrouwelijke gegevens. Beperk het filter tot het verkeer dat je nodig hebt en verwijder bestanden na de analyse.
- Op een druk netwerk kan de SSH-verbinding zelf de bottleneck worden; gebruik dan een strak filter.

## Controle achteraf

- Controleer in Wireshark dat het verwachte verkeer binnenkomt en dat er geen SSH-pakketten tussen staan.
- Controleer op de server dat er geen tcpdump-proces is blijven draaien (`pgrep tcpdump`).
---
id: linux-arping-dubbel-ip-detecteren
title: Een dubbel IP-adres opsporen met arping
category: netwerken
subcategory: IP-adressering
description: Laat zien hoe je met arping op laag 2 controleert welk MAC-adres op een IP-adres antwoordt, hoe Duplicate Address Detection werkt en hoe je zo een adresconflict opspoort.
kind: command
platform: Linux
difficulty: beginner
tech: [Netwerken, Linux, ARP, IPv4]
tags: [arping, arp, dubbel-ip, adresconflict, duplicate-address-detection, mac-adres, laag-2, iputils, troubleshooting]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: Linux man-pages | https://man7.org/linux/man-pages/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Vaststellen of twee apparaten hetzelfde IP-adres gebruiken, ook als ICMP (ping) wordt geblokkeerd. ARP werkt op laag 2 en wordt niet door een hostfirewall tegengehouden.

## Commando's (iputils-arping)

```bash
sudo arping -I eth0 -c 3 192.0.2.50
sudo arping -D -I eth0 -c 2 192.0.2.50; echo "exitcode $?"
```

- De eerste opdracht toont elk antwoord met het MAC-adres van de afzender.
- `-D` is Duplicate Address Detection: exitcode `0` betekent dat niemand antwoordde (adres vrij), `1` dat het adres al in gebruik is.

Let op: er bestaan twee verschillende programma's met de naam `arping` (iputils en de versie van Thomas Habets) met andere opties. Controleer met `arping -V` welke je hebt.

## Een conflict herkennen

```text
Unicast reply from 192.0.2.50 [00:1A:2B:3C:4D:5E]  0.8ms
Unicast reply from 192.0.2.50 [00:1A:2B:99:88:77]  1.1ms
```

Twee verschillende MAC-adressen op hetzelfde IP-adres: er is een conflict.

## Het apparaat vinden

1. Zoek de fabrikant van het MAC-adres op aan de hand van de eerste drie bytes (OUI).
2. Zoek het MAC-adres op in de MAC-adrestabel van de switch om de poort te vinden.
3. Controleer de DHCP-server: is het adres uitgedeeld, of heeft iemand het handmatig ingesteld?

## Controle achteraf

- Na het oplossen moet `arping -D` exitcode `0` geven als het juiste apparaat uitstaat, en één MAC-adres tonen als het aanstaat.
