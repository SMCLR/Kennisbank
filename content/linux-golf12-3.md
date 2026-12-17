---
id: lnx12-iproute2-policy-routing-tables
title: Policy-based routing met meerdere routetabellen in Linux iproute2
category: linux
subcategory: Netwerk
description: Configureer brongebaseerde routering met meerdere routetabellen en ip rule in Linux voor servers met meerdere netwerkinterfaces of gateways.
kind: procedure
platform: Linux (Ubuntu, Debian, RHEL, Rocky)
difficulty: gevorderd
tech: [Linux, iproute2, Networking]
tags: [iproute2, policy-routing, ip-rule, ip-route, multi-homed, linux]
wp: [B1-K2-W1, P2-K1-W1]
related: [lnx12-vrf-virtual-routing-forwarding-linux, lnx12-netplan-vlans-bonding-ubuntu, lnx12-systemd-networkd-static-vlan-config]
status: unverified
---
# Policy-based routing met meerdere routetabellen in Linux iproute2

Een Linux-server met twee netwerkinterfaces op verschillende subnetten en gateways (een multi-homed host) krijgt vaak last van asymmetrische routering. Verkeer dat binnenkomt op de tweede interface verlaat de server via de standaardgateway van de eerste interface, waarna firewalls of reverse path filtering (`rp_filter`) de pakketten blokkeren. Met policy-based routing (PBR) in `iproute2` stuur je verkeer op basis van het bron-IP-adres via een eigen routetabel terug over de juiste interface.

## Wanneer gebruik je policy-based routing?

Standaard raadpleegt de Linux-kernel alleen de tabel `main` op basis van het bestemmingsadres. Met `ip rule` voeg je voorwaarden toe — zoals bronadres (`from`), binnenkomende interface (`iif`) of firewall-markering (`fwmark`) — die verwijzen naar een aparte routetabel.

Voorbeeldscenario:
- `ens192`: `10.10.10.20/24` met standaardgateway `10.10.10.1` (beheernetwerk).
- `ens224`: `192.168.50.20/24` met gateway `192.168.50.1` (DMZ of tweede ISP).

## Stap 1: Huidige regels en tabellen inspecteren

Bekijk eerst de standaard RPDB-regels (Routing Policy Database) en de bekende tabelnamen.

```bash safe
ip rule show
```

Voorbeelduitvoer:

```output
0:      from all lookup local
32766:  from all lookup main
32767:  from all lookup default
```

Regels worden van laag naar hoog op prioriteit verwerkt. De tabelnamen staan in `/etc/iproute2/rt_tables` (of op nieuwere distributies in `/usr/share/iproute2/rt_tables` met eigen uitbreidingen in `/etc/iproute2/rt_tables.d/`).

```bash safe
cat /etc/iproute2/rt_tables
```

## Stap 2: Een eigen routetabel registreren

Kies een vrij tabelnummer tussen `1` en `252` (bijvoorbeeld `100`) en geef de tabel een herkenbare naam zoals `dmz_wan`.

```bash change admin
echo "100 dmz_wan" | sudo tee -a /etc/iproute2/rt_tables
```

> [!TIP] Op systemen met een recente `iproute2`-versie kun je ook een los bestand aanmaken in `/etc/iproute2/rt_tables.d/dmz_wan.conf`, zodat pakketupdates `/etc/iproute2/rt_tables` niet overschrijven.

## Stap 3: Routes en policy-regels toevoegen

Voeg zowel de directe subnetroute als de standaardgateway toe aan tabel `dmz_wan`. Koppel daarna een regel voor verkeer afkomstig van `192.168.50.20`.

```bash change admin
sudo ip route add 192.168.50.0/24 dev ens224 src 192.168.50.20 table dmz_wan
sudo ip route add default via 192.168.50.1 dev ens224 table dmz_wan
sudo ip rule add from 192.168.50.20/32 table dmz_wan priority 100
```

Wil je ook dat verkeer bestemd voor het volledige subnet of binnenkomend via `ens224` deze tabel gebruikt, voeg dan gericht een extra regel toe:

```bash change admin
sudo ip rule add to 192.168.50.20/32 table main priority 90
```

## Stap 4: Route-evaluatie testen en controleren

Controleer met `ip route get` welk pad de kernel kiest voor een specifiek bron- en doeladres, zonder daadwerkelijk verkeer te versturen.

```bash safe
ip route show table dmz_wan
ip rule show
ip route get 8.8.8.8 from 192.168.50.20
```

Verwachte uitvoer van de laatste opdracht:

```output
8.8.8.8 from 192.168.50.20 via 192.168.50.1 dev ens224 table dmz_wan uid 1000
    cache
```

Controleer vervolgens met `ping -I` of verkeer via de tweede interface werkelijk antwoord krijgt:

```bash safe
ping -c 3 -I 192.168.50.20 192.168.50.1
```

## Persistentie en veelgemaakte fouten

Handmatige `ip rule`- en `ip route`-commando's verdwijnen na een herstart. Leg ze permanent vast in je netwerkbeheerder:
- **Ubuntu (Netplan):** gebruik `routes:` en `routing-policy:` onder de interface in `/etc/netplan/*.yaml`.
- **RHEL/Rocky (NetworkManager):** gebruik `nmcli connection modify <naam> +ipv4.routes "..."` en `+ipv4.routing-rules "priority 100 from 192.168.50.20 table 100"`.
- **systemd-networkd:** gebruik `[Route]` en `[RoutingPolicyRule]` in het `.network`-bestand.

Veelgemaakte fouten:
- **Directe subnetroute vergeten in de nieuwe tabel:** als alleen `default via ...` in tabel `dmz_wan` staat, kan lokaal verkeer naar het eigen subnet onnodig via de router worden gestuurd.
- **Strikte `rp_filter`:** bij asymmetrisch verkeer kan `net.ipv4.conf.all.rp_filter=1` pakketten droppen. Controleer met `sysctl net.ipv4.conf.all.rp_filter` en zet deze waar nodig op `2` (loose mode).
- **Verkeerde prioriteit:** een regel met een hoger getal dan `32766` wordt nooit bereikt omdat `main` daar al op matcht.

## Opruimen of terugdraaien

```bash change admin
sudo ip rule del from 192.168.50.20/32 table dmz_wan priority 100
sudo ip route flush table dmz_wan
```

---
id: lnx12-netplan-vlans-bonding-ubuntu
title: LACP-bonding en VLAN-interfaces configureren met Netplan op Ubuntu Server
category: linux
subcategory: Netwerk
description: Configureer redundante 802.3ad LACP-bonding met getagde VLAN-interfaces op Ubuntu Server via Netplan en valideer veilig met netplan try.
kind: procedure
platform: Ubuntu Server 22.04 / 24.04
difficulty: gemiddeld
tech: [Ubuntu, Netplan, Networking, LACP, VLAN]
tags: [netplan, bonding, lacp, 802.3ad, vlan, ubuntu]
wp: [B1-K2-W1, P2-K1-W1]
related: [lnx12-iproute2-policy-routing-tables, lnx12-systemd-networkd-static-vlan-config, lnx12-ethtool-ringbuffer-offloading-tuning]
status: unverified
---
# LACP-bonding en VLAN-interfaces configureren met Netplan op Ubuntu Server

Op productieservers combineer je vaak twee fysieke netwerkpoorten in een LACP-bond (IEEE 802.3ad) voor redundantie en hogere doorvoer, waarna je over die bond meerdere VLAN's aanbiedt. Op Ubuntu Server configureer je dit declaratief in YAML via Netplan, dat standaard `systemd-networkd` aanstuurt.

## Vereisten

- Twee fysieke netwerkinterfaces (bijvoorbeeld `ens192` en `ens224`) aangesloten op switchpoorten die als LACP-port-channel (active) en VLAN-trunk zijn geconfigureerd.
- Root- of `sudo`-rechten, en bij voorkeur consoletoegang (iLO/iDRAC/VM-console) tijdens het wijzigen van netwerkinstellingen.

## Stap 1: Interfacenamen en huidige status opvragen

Controleer de exacte namen van de netwerkinterfaces en bestaande Netplan-bestanden:

```bash safe
ip -br link show
ls -la /etc/netplan/
```

Voorbeelduitvoer:

```output
lo               UNKNOWN        00:00:00:00:00:00 <LOOPBACK,UP,LOWER_UP>
ens192           UP             00:50:56:a1:10:01 <BROADCAST,MULTICAST,UP,LOWER_UP>
ens224           UP             00:50:56:a1:10:02 <BROADCAST,MULTICAST,UP,LOWER_UP>
```

## Stap 2: Netplan-configuratie aanmaken

Maak een back-up van het bestaande configuratiebestand en maak `/etc/netplan/01-bond-vlans.yaml` aan. Zorg dat het bestand alleen voor root leesbaar is (`chmod 600`), anders geeft Netplan een waarschuwing.

```yaml
network:
  version: 2
  renderer: networkd
  ethernets:
    ens192:
      dhcp4: false
      dhcp6: false
    ens224:
      dhcp4: false
      dhcp6: false
  bonds:
    bond0:
      interfaces:
        - ens192
        - ens224
      dhcp4: false
      dhcp6: false
      parameters:
        mode: 802.3ad
        lacp-rate: fast
        mii-monitor-interval: 100
        transmit-hash-policy: layer3+4
  vlans:
    vlan10:
      id: 10
      link: bond0
      addresses:
        - 10.10.10.25/24
      routes:
        - to: default
          via: 10.10.10.1
      nameservers:
        addresses:
          - 10.10.10.53
          - 1.1.1.1
    vlan20:
      id: 20
      link: bond0
      addresses:
        - 10.20.20.25/24
```

Stel de juiste bestandsrechten in:

```bash change admin
sudo chmod 600 /etc/netplan/01-bond-vlans.yaml
```

> [!LET OP] Gebruik in Netplan op Ubuntu 22.04+ altijd `routes: [{to: default, via: ...}]` in plaats van het verouderde `gateway4:`. Controleer ook dat `lacp-rate` (`fast` of `slow`) overeenkomt met de switchconfiguratie.

## Stap 3: Valideren en veilig toepassen

Test eerst de YAML-syntaxis met `netplan generate` en pas de configuratie vervolgens toe met `netplan try`. Als je SSH-verbinding wegvalt en je niet binnen 120 seconden op Enter drukt, draait Netplan de wijziging automatisch terug.

```bash change admin
sudo netplan generate
sudo netplan try --timeout 120
```

Zodra de verbinding blijft werken, druk je op Enter om de configuratie definitief op te slaan.

## Stap 4: Bond- en VLAN-status controleren

Controleer zowel de interfaces als de LACP-onderhandeling in `/proc/net/bonding/bond0`:

```bash safe
ip -br addr show
cat /proc/net/bonding/bond0
```

Waar je op let in `/proc/net/bonding/bond0`:
- `Bonding Mode: IEEE 802.3ad Dynamic link aggregation`
- `MII Status: up` bij zowel `bond0` als elke slave-interface (`ens192`, `ens224`).
- Beide slaves hebben dezelfde `Aggregator ID` en een geldige `Partner System` MAC-adres van de switch. Als `Partner System` op `00:00:00:00:00:00` staat, ontvangt de server geen LACPDU's van de switch.

## Veelgemaakte fouten

- **Twee default gateways:** zet `to: default` slechts op één VLAN-interface, tenzij je bewust policy-based routing configureert.
- **Conflicterende Netplan-bestanden:** oude cloud-init-bestanden zoals `50-cloud-init.yaml` kunnen nog DHCP op `ens192` aanzetten. Verplaats of schakel oude bestanden uit.
- **Tabs in YAML:** YAML accepteert uitsluitend spaties voor inspringing; tabs veroorzaken directe parsefouten bij `netplan generate`.

---
id: lnx12-nmcli-team-bond-bridge-rhel
title: Netwerk-bonding en bridges beheren met nmcli op RHEL en Rocky Linux
category: linux
subcategory: Netwerk
description: Maak een active-backup of LACP-bond en koppel deze aan een Linux-bridge voor virtualisatie met nmcli op RHEL, Rocky Linux en AlmaLinux.
kind: procedure
platform: RHEL 8/9, Rocky Linux 8/9, AlmaLinux 8/9
difficulty: gemiddeld
tech: [RHEL, Rocky Linux, NetworkManager, nmcli, Networking]
tags: [nmcli, networkmanager, bonding, bridge, rhel, rocky-linux]
wp: [B1-K2-W1, P2-K1-W1]
related: [lnx12-linux-bridge-stp-vlan-filtering, lnx12-netplan-vlans-bonding-ubuntu, lnx12-ethtool-ringbuffer-offloading-tuning]
status: unverified
---
# Netwerk-bonding en bridges beheren met nmcli op RHEL en Rocky Linux

Op RHEL, Rocky Linux en AlmaLinux beheert NetworkManager alle netwerkprofielen. Met het CLI-gereedschap `nmcli` maak je reproduceerbare en persistente configuraties in `/etc/NetworkManager/system-connections/` zonder handmatig sleutelbestanden te bewerken. In deze procedure bouwen we een LACP-bond (`bond0`) die als uplink dient voor een bridge (`br0`), een veelgebruikte opzet voor KVM/libvirt-hosts.

> [!INFO] Vanaf RHEL 9 is `network-scripts` (`ifcfg-*`) uitgefaseerd en wordt `teamd` (`nmcli ... type team`) niet langer aanbevolen. Gebruik voor nieuwe opstellingen altijd kernel-`bonding` via NetworkManager.

## Stap 1: Beschikbare interfaces en profielen bekijken

```bash safe
nmcli device status
nmcli connection show
```

Voorbeelduitvoer:

```output
DEVICE  TYPE      STATE         CONNECTION
ens192  ethernet  connected     ens192
ens224  ethernet  disconnected  --
lo      loopback  unmanaged     --
```

## Stap 2: Een bridge aanmaken

Maak eerst de bridge `br0` aan met statische IP-configuratie en STP (Spanning Tree Protocol) ingeschakeld of uitgeschakeld afhankelijk van het netwerkontwerp.

```bash change admin
sudo nmcli connection add type bridge con-name br0 ifname br0 \
  ipv4.method manual \
  ipv4.addresses 10.10.20.15/24 \
  ipv4.gateway 10.10.20.1 \
  ipv4.dns "10.10.20.53 1.1.1.1" \
  bridge.stp no
```

## Stap 3: Een LACP-bond aanmaken en aan de bridge koppelen

Maak `bond0` aan en stel `br0` direct in als `master` (controller), zodat de bond zelf geen IP-adres krijgt maar layer-2-verkeer doorgeeft aan de bridge.

```bash change admin
sudo nmcli connection add type bond con-name bond0 ifname bond0 \
  bond.options "mode=802.3ad,miimon=100,lacp_rate=fast,xmit_hash_policy=layer3+4" \
  master br0 slave-type bridge
```

Koppel nu de twee fysieke interfaces (`ens192` en `ens224`) als poorten aan `bond0`:

```bash change admin
sudo nmcli connection add type ethernet con-name bond0-port1 ifname ens192 master bond0 slave-type bond
sudo nmcli connection add type ethernet con-name bond0-port2 ifname ens224 master bond0 slave-type bond
```

## Stap 4: Profielen veilig activeren

> [!WAARSCHUWING] Als je via SSH op `ens192` bent verbonden, verbreekt het uitschakelen van het oude `ens192`-profiel tijdelijk de sessie. Schakel het oude profiel uit en breng de nieuwe profielen in één commando omhoog, of voer dit uit via de console.

```bash change admin
sudo nmcli connection modify ens192 connection.autoconnect no
sudo nmcli connection up br0
sudo nmcli connection up bond0
sudo nmcli connection up bond0-port1
sudo nmcli connection up bond0-port2
```

## Stap 5: Controleren

Controleer de status in NetworkManager, de Linux-bridge en de kernel-bond:

```bash safe
nmcli connection show --active
bridge link show
cat /proc/net/bonding/bond0
```

Verwachte uitvoer van `bridge link show` (ingekort):

```output
4: bond0: <BROADCAST,MULTICAST,MASTER,UP,LOWER_UP> mtu 1500 master br0 state forwarding priority 32 cost 100
```

## Veelgemaakte fouten

- **Oud autoconnect-profiel blijft actief:** na een herstart kaapt het oorspronkelijke `ens192`-profiel soms de interface weg van `bond0-port1`. Zet `connection.autoconnect no` of verwijder het oude profiel zodra `br0` stabiel werkt.
- **Bridge heeft geen IP terwijl bond wel een IP heeft:** zodra een interface onderdeel is van een bridge, hoort het IP-adres uitsluitend op de bridge (`br0`) te staan.
- **Verkeerde `slave-type`:** vergeet `slave-type bridge` of `slave-type bond` niet wanneer je geneste structuren (ethernet -> bond -> bridge) met `nmcli` aanmaakt.

---
id: lnx12-systemd-networkd-static-vlan-config
title: Lichtgewicht netwerkconfiguratie met systemd-networkd en VLANs
category: linux
subcategory: Netwerk
description: Configureer statische IP-adressen en getagde VLAN-interfaces direct met systemd-networkd en networkctl zonder Netplan of NetworkManager.
kind: procedure
platform: Linux (Debian, Ubuntu, Arch, Fedora)
difficulty: gemiddeld
tech: [Linux, systemd-networkd, VLAN, Networking]
tags: [systemd-networkd, networkctl, vlan, static-ip, linux]
wp: [B1-K2-W1, P2-K1-W1]
related: [lnx12-netplan-vlans-bonding-ubuntu, lnx12-iproute2-policy-routing-tables, lnx12-linux-bridge-stp-vlan-filtering]
status: unverified
---
# Lichtgewicht netwerkconfiguratie met systemd-networkd en VLANs

`systemd-networkd` is een snelle, lichtgewicht netwerkdaemon die onderdeel is van systemd. Op minimale servers, containers, routers of Debian/Arch-systemen biedt `systemd-networkd` directe controle via overzichtelijke INI-bestanden in `/etc/systemd/network/`, zonder extra abstractielagen zoals Netplan of NetworkManager.

## Hoe werken bestanden in `/etc/systemd/network/`?

`systemd-networkd` kent drie hoofdtypen configuratiebestanden die op alfabetische volgorde worden ingelezen:
- `.link`: laag-niveau apparaatinstellingen (MAC-adres, naam, MTU, wake-on-LAN).
- `.netdev`: virtuele netwerkapparaten aanmaken (zoals VLAN, bridge, bond, WireGuard, VRF).
- `.network`: IP-configuratie, routes, DNS en koppeling van virtuele apparaten aan fysieke interfaces.

## Stap 1: Controleren of er geen andere netwerkbeheerder conflicteert

Zorg dat NetworkManager of `ifupdown` dezelfde interface niet tegelijk beheert.

```bash safe
systemctl status systemd-networkd
networkctl list
```

## Stap 2: Virtuele VLAN-apparaten definiëren (`.netdev`)

Maak een VLAN-interface `vlan100` aan voor VLAN ID `100` in `/etc/systemd/network/10-vlan100.netdev`:

```ini
[NetDev]
Name=vlan100
Kind=vlan

[VLAN]
Id=100
```

## Stap 3: Fysieke trunk-interface koppelen (`.network`)

Koppel `vlan100` aan de fysieke interface `enp1s0` via `/etc/systemd/network/20-enp1s0.network`. Als `enp1s0` alleen als trunk dient zonder untagged IP-adres, schakel je link-local en DHCP uit.

```ini
[Match]
Name=enp1s0

[Network]
VLAN=vlan100
LinkLocalAddressing=no
LLDP=yes
EmitLLDP=nearest-bridge
```

## Stap 4: Statisch IP-adres en routes op de VLAN-interface instellen

Configureer het IP-adres, de standaardgateway en DNS-servers op `vlan100` in `/etc/systemd/network/30-vlan100.network`:

```ini
[Match]
Name=vlan100

[Network]
Address=10.100.0.10/24
Gateway=10.100.0.1
DNS=10.100.0.53
Domains=intern.example.local
```

> [!TIP] Wil je DNS automatisch door `systemd-networkd` laten doorgeven aan het systeem? Zorg dan dat `systemd-resolved` actief is en `/etc/resolv.conf` een symlink is naar `/run/systemd/resolve/stub-resolv.conf`.

## Stap 5: Configuratie activeren en herladen

Schakel de service in (indien nog niet actief) en herlaad de configuratie zonder bestaande verbindingen onnodig te verbreken:

```bash change admin
sudo systemctl enable --now systemd-networkd
sudo networkctl reload
```

Wanneer je een nieuw `.netdev`-bestand hebt toegevoegd, kan een herstart van `systemd-networkd` nodig zijn als het virtuele apparaat nog niet verschijnt:

```bash change admin
sudo systemctl restart systemd-networkd
```

## Stap 6: Verifiëren met `networkctl`

```bash safe
networkctl list
networkctl status vlan100
```

Voorbeelduitvoer van `networkctl list`:

```output
IDX LINK    TYPE     OPERATIONAL SETUP
  1 lo      loopback carrier     unmanaged
  2 enp1s0  ether    degraded    configured
  3 vlan100 vlan     routable    configured
```

`degraded` bij `enp1s0` is normaal voor een pure trunk-interface zonder eigen IP-adres; `vlan100` moet op `routable` en `configured` staan.

## Veelgemaakte fouten

- **Verkeerde bestandsrechten:** `systemd-networkd` draait als gebruiker `systemd-network` en moet de bestanden in `/etc/systemd/network/` kunnen lezen (`chmod 644`, niet `600` met eigenaar `root:root`).
- **Bestandsnamen zonder numeriek voorvoegsel:** `systemd-networkd` gebruikt het eerste `.network`-bestand dat op een interface matcht. Geef specifieke bestanden altijd een lager nummer (bijvoorbeeld `20-...`) dan algemene fallback-bestanden (`99-...`).
- **Typfout in sectienaam:** INI-secties zoals `[NetDev]` en `[Network]` zijn hoofdlettergevoelig. Controleer foutmeldingen altijd met `journalctl -u systemd-networkd -n 50`.

---
id: lnx12-linux-bridge-stp-vlan-filtering
title: Linux bridge met VLAN-filtering en STP configureren met ip en bridge
category: linux
subcategory: Netwerk
description: Richt een VLAN-aware Linux-bridge in met STP, trunkpoorten en accesspoorten via ip link en bridge vlan voor virtualisatie en netwerklabs.
kind: procedure
platform: Linux (kernel 4.x+)
difficulty: gevorderd
tech: [Linux, iproute2, Bridge, VLAN, STP]
tags: [bridge, vlan-filtering, stp, iproute2, layer2, linux]
wp: [B1-K2-W1, P2-K1-W2]
related: [lnx12-nmcli-team-bond-bridge-rhel, lnx12-systemd-networkd-static-vlan-config, lnx12-vrf-virtual-routing-forwarding-linux]
status: unverified
---
# Linux bridge met VLAN-filtering en STP configureren met ip en bridge

Een moderne Linux-kernel ondersteunt VLAN-filtering direct op een bridge-interface. Daarmee gedraagt één enkele Linux-bridge zich als een volwaardige managed Layer-2 switch met accesspoorten (untagged/PVID), trunkpoorten (tagged) en Spanning Tree Protocol (STP) — zonder voor elk VLAN een aparte bridge te hoeven bouwen.

## Scenario

We richten bridge `br0` in met:
- `ens192`: uplink-trunk naar de fysieke switch (VLAN 10 en VLAN 20 getagd).
- `tap10`: VM-interface als accesspoort in VLAN 10 (untagged, PVID 10).
- `tap20`: VM-interface als accesspoort in VLAN 20 (untagged, PVID 20).
- STP ingeschakeld om Layer-2 loops te voorkomen.

## Stap 1: Een VLAN-aware bridge aanmaken met STP

Maak `br0` aan met `vlan_filtering 1`, `stp_state 1` en standaard geen onbedoelde default PVID (`vlan_default_pvid 0`) zodat poorten pas verkeer doorlaten nadat je expliciet VLAN's toewijst.

```bash change admin
sudo ip link add name br0 type bridge vlan_filtering 1 vlan_default_pvid 0 stp_state 1
sudo ip link set dev br0 up
```

## Stap 2: Poorten toevoegen aan de bridge

Koppel de uplink en virtuele interfaces aan `br0` en zet ze `up`:

```bash change admin
sudo ip link set dev ens192 master br0
sudo ip link set dev tap10 master br0
sudo ip link set dev tap20 master br0
sudo ip link set dev ens192 up
sudo ip link set dev tap10 up
sudo ip link set dev tap20 up
```

## Stap 3: VLAN-lidmaatschap instellen (trunk en access)

Gebruik het commando `bridge vlan` uit `iproute2` om per poort de toegestane VLAN's in te stellen.

Voor de trunkpoort `ens192` (VLAN 10 en 20 getagd):

```bash change admin
sudo bridge vlan add dev ens192 vid 10
sudo bridge vlan add dev ens192 vid 20
```

Voor de accesspoorten `tap10` en `tap20` gebruik je `pvid untagged`, zodat binnenkomende untagged frames de juiste VLAN-tag krijgen en uitgaande frames zonder tag de poort verlaten:

```bash change admin
sudo bridge vlan add dev tap10 vid 10 pvid untagged
sudo bridge vlan add dev tap20 vid 20 pvid untagged
```

## Stap 4: Optioneel een management-SVI op de host zelf aanmaken

Als de Linux-host zelf bereikbaar moet zijn in VLAN 10 via `br0`, geef je `br0` met het trefwoord `self` toegang tot VLAN 10 en maak je een VLAN-subinterface op `br0`:

```bash change admin
sudo bridge vlan add dev br0 vid 10 self
sudo ip link add link br0 name br0.10 type vlan id 10
sudo ip addr add 10.10.10.5/24 dev br0.10
sudo ip link set dev br0.10 up
```

## Stap 5: Status, VLAN-tabel en MAC-tabel controleren

```bash safe
bridge vlan show
bridge link show
bridge fdb show br br0
```

Voorbeelduitvoer van `bridge vlan show`:

```output
port              vlan-id
br0               10
ens192            10
                  20
tap10             10 PVID Egress Untagged
tap20             20 PVID Egress Untagged
```

Controleer de STP-status en bridge-parameters met:

```bash safe
ip -d link show br0
```

Let op `stp_state 1`, `vlan_filtering 1` en de poortstatus `state forwarding` bij `bridge link show`.

## Veelgemaakte fouten

- **`self` vergeten bij `br0`:** zonder `bridge vlan add dev br0 vid 10 self` bereikt verkeer uit VLAN 10 de host-interface `br0.10` niet.
- **Standaard PVID 1 blijft staan:** als je `vlan_default_pvid 0` niet meegeeft, krijgen alle poorten automatisch VLAN 1 als PVID, wat een veiligheidsrisico vormt bij strikte segmentatie.
- **Niet persistent:** configuraties met `ip` en `bridge` zijn vluchtig. Voor blijvende opstellingen leg je deze vast in `systemd-networkd` (`[BridgeVLAN]`), Netplan of NetworkManager (`nmcli`).

---
id: lnx12-wireguard-site-to-site-linux-router
title: WireGuard site-to-site VPN-tunnel opzetten tussen twee Linux-routers
category: linux
subcategory: Netwerk
description: Koppel twee kantoor- of datacenternetwerken veilig aan elkaar met een WireGuard site-to-site VPN-tunnel, IP-forwarding en systemd wg-quick.
kind: procedure
platform: Linux (Ubuntu, Debian, RHEL, Rocky)
difficulty: gemiddeld
tech: [Linux, WireGuard, VPN, Routing]
tags: [wireguard, vpn, site-to-site, wg-quick, routing, linux]
wp: [B1-K2-W2, P2-K1-W2]
related: [lnx12-iproute2-policy-routing-tables, lnx12-ss-socket-statistieken-luisterpoorten, lnx12-vrf-virtual-routing-forwarding-linux]
status: unverified
---
# WireGuard site-to-site VPN-tunnel opzetten tussen twee Linux-routers

WireGuard is een snelle, moderne VPN-oplossing die direct in de Linux-kernel (vanaf versie 5.6) is geïntegreerd. Voor een site-to-site koppeling tussen twee locaties heb je geen zware daemon of complexe certificatenketen nodig: een sleutelpaar per router, één UDP-poort en duidelijke `AllowedIPs`-regels volstaan.

## Topologie

| Locatie | Publiek IP | Tunnel-IP (`wg0`) | Lokaal LAN-subnet |
|---|---|---|---|
| Site A (Hoofdkantoor) | `203.0.113.10` | `10.200.0.1/30` | `10.10.0.0/24` |
| Site B (Nevenvestiging) | `198.51.100.20` | `10.200.0.2/30` | `10.20.0.0/24` |

## Stap 1: WireGuard-tools installeren en sleutels genereren

Installeer `wireguard-tools` op beide Linux-routers (op Ubuntu/Debian via `apt install wireguard-tools`, op RHEL/Rocky via `dnf install wireguard-tools`). Genereer daarna op **beide** routers een eigen sleutelpaar met strikte rechten (`umask 077`):

```bash change admin
sudo sh -c 'umask 077; wg genkey | tee /etc/wireguard/private.key | wg pubkey > /etc/wireguard/public.key'
sudo cat /etc/wireguard/public.key
```

> [!GEVAAR] Deel uitsluitend de inhoud van `public.key` tussen de routers. Kopieer of verstuur `private.key` nooit over onbeveiligde kanalen.

## Stap 2: IP-forwarding inschakelen op beide routers

Schakel IPv4-forwarding permanent in zodat pakketten tussen het lokale LAN en `wg0` worden doorgestuurd:

```bash change admin
echo "net.ipv4.ip_forward = 1" | sudo tee /etc/sysctl.d/99-wireguard-forwarding.conf
sudo sysctl --system
```

## Stap 3: Configuratie op Site A (`/etc/wireguard/wg0.conf`)

Vervang `<PRIVATE_KEY_A>` en `<PUBLIC_KEY_B>` door de werkelijke sleutels.

```ini
[Interface]
Address = 10.200.0.1/30
ListenPort = 51820
PrivateKey = <PRIVATE_KEY_A>

[Peer]
PublicKey = <PUBLIC_KEY_B>
Endpoint = 198.51.100.20:51820
AllowedIPs = 10.200.0.2/32, 10.20.0.0/24
PersistentKeepalive = 25
```

## Stap 4: Configuratie op Site B (`/etc/wireguard/wg0.conf`)

```ini
[Interface]
Address = 10.200.0.2/30
ListenPort = 51820
PrivateKey = <PRIVATE_KEY_B>

[Peer]
PublicKey = <PUBLIC_KEY_A>
Endpoint = 203.0.113.10:51820
AllowedIPs = 10.200.0.1/32, 10.10.0.0/24
PersistentKeepalive = 25
```

Zet op beide routers de bestandsrechten strak:

```bash change admin
sudo chmod 600 /etc/wireguard/wg0.conf
```

## Stap 5: Tunnel starten en firewall openzetten

Zorg dat UDP-poort `51820` op de externe interface openstaat in je firewall (`nftables`, `ufw` of `firewalld`) en dat forwarding tussen `wg0` en de LAN-interface is toegestaan. Start vervolgens de tunnel via systemd:

```bash change admin
sudo systemctl enable --now wg-quick@wg0
```

## Stap 6: Verbinding en routering testen

Controleer op beide routers de handshake, overgedragen bytes en de automatisch aangemaakte routes:

```bash safe
sudo wg show
ip route show dev wg0
```

Voorbeelduitvoer van `wg show`:

```output
interface: wg0
  public key: <PUBLIC_KEY_A>
  private key: (hidden)
  listening port: 51820

peer: <PUBLIC_KEY_B>
  endpoint: 198.51.100.20:51820
  allowed ips: 10.200.0.2/32, 10.20.0.0/24
  latest handshake: 12 seconds ago
  transfer: 4.82 KiB received, 5.10 KiB sent
  persistent keepalive: every 25 seconds
```

Test daarna connectiviteit vanuit Site A naar zowel het tunnel-IP als een host op het LAN van Site B:

```bash safe
ping -c 3 10.200.0.2
ping -c 3 10.20.0.10
```

## Veelgemaakte fouten

- **Geen `latest handshake` zichtbaar:** controleer of UDP-poort 51820 op beide firewalls openstaat en of de publieke sleutels niet per ongeluk zijn verwisseld.
- **Tunnel-IP pingt wel, LAN-hosts niet:** controleer of `net.ipv4.ip_forward = 1` actief is, of de firewall `FORWARD`-verkeer tussen `wg0` en het LAN toestaat, en of de LAN-hosts deze Linux-router als gateway (of een statische route) voor het externe subnet gebruiken.
- **Overlappende `AllowedIPs`:** binnen één WireGuard-interface mag hetzelfde subnet maar bij één `[Peer]` in `AllowedIPs` staan.

---
id: lnx12-ethtool-ringbuffer-offloading-tuning
title: Netwerkkaart-instellingen, ringbuffers en offloading controleren met ethtool
category: linux
subcategory: Netwerk
description: Inspecteer linksnelheid, fouttellers, ringbuffers en hardware-offloading (TSO/GSO/GRO) van Linux-netwerkkaarten met ethtool bij prestatieproblemen.
kind: command
platform: Linux (alle distributies)
difficulty: gemiddeld
tech: [Linux, ethtool, Networking, Performance]
tags: [ethtool, nic, ringbuffer, offloading, packet-drops, troubleshooting]
wp: [B1-K1-W2, P2-K2-W1]
related: [lnx12-netplan-vlans-bonding-ubuntu, lnx12-nmcli-team-bond-bridge-rhel, lnx12-tc-traffic-control-bandbreedte-limiet]
status: unverified
---
# Netwerkkaart-instellingen, ringbuffers en offloading controleren met ethtool

Wanneer een Linux-server onverklaarbare packet loss, trage doorvoer of duplex-problemen vertoont, ligt de oorzaak regelmatig op driver- of hardwareniveau van de netwerkkaart (NIC). Met `ethtool` lees je de fysieke linkstatus, hardware-tellers, ringbuffers en offload-functies direct uit en kun je parameters gericht bijstellen.

## Basiscontrole: linkstatus, snelheid en driver

Bekijk snelheid, duplex-modus en of er een fysieke kabel/carrier gedetecteerd is:

```bash safe
ethtool ens192
```

Voorbeelduitvoer (ingekort):

```output
Settings for ens192:
        Supported ports: [ TP ]
        Speed: 10000Mb/s
        Duplex: Full
        Auto-negotiation: on
        Link detected: yes
```

Controleer welke kerneldriver en firmwareversie de NIC gebruikt:

```bash safe
ethtool -i ens192
```

## Hardware-tellers en packet drops opsporen

Met `-S` toon je alle NIC-specifieke tellers (zoals `rx_missed_errors`, `rx_no_buffer_count`, `rx_crc_errors` of `tx_dropped`). Filter op fouten of drops om snel afwijkingen te zien:

```bash safe
ethtool -S ens192 | grep -iE "err|drop|miss|fifo|over|crc"
```

- Stijgende **CRC- of frame-fouten** wijzen vaak op een defecte kabel, slechte SFP-transceiver of duplex-mismatch.
- Stijgende **`rx_missed_errors` of `rx_no_buffer_count`** wijzen erop dat de kernel pakketten niet snel genoeg uit de ringbuffer van de NIC leest tijdens verkeerspieken.

## Ringbuffers controleren en vergroten

Bekijk de maximale en huidige grootte van de RX/TX-ringbuffers:

```bash safe
ethtool -g ens192
```

Voorbeelduitvoer:

```output
Ring parameters for ens192:
Pre-set maximums:
RX:             4096
TX:             4096
Current hardware settings:
RX:             256
TX:             256
```

Als `RX` veel lager staat dan het maximum en je ziet `rx_missed_errors` bij piekbelasting, kun je de ringbuffer vergroten:

```bash change admin
sudo ethtool -G ens192 rx 4096 tx 4096
```

> [!WAARSCHUWING] Het wijzigen van ringbuffers met `ethtool -G` kan de netwerkinterface op sommige NIC-drivers heel kort resetten, waardoor actieve verbindingen kort kunnen haperen. Voer dit bij voorkeur buiten piekuren uit.

## Hardware-offloading (TSO, GSO, GRO, checksum) inspecteren

Netwerkkaarten nemen taken van de CPU over, zoals TCP Segmentation Offload (`tso`), Generic Segmentation Offload (`gso`) en Generic Receive Offload (`gro`). Bekijk de actuele status met `-k`:

```bash safe
ethtool -k ens192 | grep -E "tcp-segmentation-offload|generic-segmentation-offload|generic-receive-offload|rx-checksumming|tx-checksumming"
```

Op een Linux-router of firewall (of bij specifieke bug-workarounds op virtuele NIC's) kan het nodig zijn om bepaalde offload-functies tijdelijk uit te schakelen om problemen te isoleren:

```bash change admin
sudo ethtool -K ens192 gro off tso off gso off
```

## Instellingen persistent maken

Wijzigingen via `ethtool` gaan verloren na een herstart. Leg definitieve tuning vast via:
- Een `systemd-networkd` `.link`-bestand (`/etc/systemd/network/10-ens192.link`) met opties zoals `RxBufferSize=` en `GenericReceiveOffload=`.
- Een NetworkManager dispatcher-script in `/etc/NetworkManager/dispatcher.d/` of een eigen `systemd`-service die na `network-online.target` draait.

## Veelgemaakte fouten

- **Uitvoer van `ethtool -S` verkeerd interpreteren:** niet elke driver gebruikt dezelfde tellernamen; vergelijk altijd twee metingen met een paar seconden tussentijd om te zien of een teller actief oploopt.
- **Offloading blind uitschakelen:** op 10 Gbps-verbindingen kan het uitschakelen van TSO/GRO het CPU-gebruik sterk verhogen. Meet altijd voor en na met bijvoorbeeld `iperf3` en `mpstat`.

---
id: lnx12-ss-socket-statistieken-luisterpoorten
title: Actieve verbindingen en luisterpoorten analyseren met ss
category: linux
subcategory: Netwerk
description: Inspecteer luisterende TCP/UDP-poorten, processen, socket-statistieken en verbindingstoestanden op Linux met het moderne ss-commando uit iproute2.
kind: command
platform: Linux (alle distributies)
difficulty: beginner
tech: [Linux, iproute2, ss, Troubleshooting]
tags: [ss, sockets, poorten, tcp, udp, troubleshooting]
wp: [B1-K1-W2, P2-K2-W1]
related: [lnx12-wireguard-site-to-site-linux-router, lnx12-tc-traffic-control-bandbreedte-limiet, lnx12-vrf-virtual-routing-forwarding-linux]
status: unverified
---
# Actieve verbindingen en luisterpoorten analyseren met ss

`ss` (Socket Statistics) is de moderne opvolger van `netstat` en maakt deel uit van `iproute2`. Waar `netstat` informatie traag uit `/proc/net/*` leest, haalt `ss` gegevens direct via de kernel-netlink-interface op. Daardoor is `ss` veel sneller — ook op servers met tienduizenden gelijktijdige verbindingen — en biedt het krachtige filteropties.

## Belangrijkste opties in één oogopslag

| Vlag | Betekenis |
|---|---|
| `-t` / `-u` | Alleen TCP- of UDP-sockets tonen |
| `-l` | Alleen luisterende (listening) sockets tonen |
| `-n` | Numerieke poorten en IP-adressen (geen trage DNS-lookup) |
| `-p` | Procesnaam en PID tonen (vereist `sudo` voor processen van andere gebruikers) |
| `-a` | Alle sockets tonen (zowel luisterend als actief) |
| `-s` | Samenvatting van alle socket-statistieken |
| `-i` | Interne TCP-informatie tonen (RTT, congestion control, cwnd) |

## Luisterpoorten en bijbehorende processen controleren

De meest gebruikte combinatie voor beheerders om te zien welke services op welke adressen en poorten luisteren:

```bash safe admin
sudo ss -tulnp
```

Voorbeelduitvoer:

```output
Netid State  Recv-Q Send-Q Local Address:Port  Peer Address:Port Process
udp   UNCONN 0      0      127.0.0.53%lo:53    0.0.0.0:*         users:(("systemd-resolve",pid=612,fd=13))
tcp   LISTEN 0      128    0.0.0.0:22          0.0.0.0:*         users:(("sshd",pid=845,fd=3))
tcp   LISTEN 0      511    127.0.0.1:5432      0.0.0.0:*         users:(("postgres",pid=1024,fd=6))
```

Let op het verschil in `Local Address`:
- `0.0.0.0:22` of `[::]:22`: bereikbaar op alle netwerkinterfaces.
- `127.0.0.1:5432`: alleen lokaal bereikbaar (loopback), dus niet vanaf andere hosts.

## Gericht filteren op poort, IP-adres of TCP-toestand

Met `ss` heb je `grep` vaak niet eens nodig. Filter direct op poort (`sport` = bronpoort, `dport` = doelpoort) of TCP-status:

```bash safe
ss -tn state established '( dport = :443 or sport = :443 )'
ss -tn state time-wait | wc -l
ss -tn dst 10.10.20.0/24
```

Veelgebruikte TCP-toestanden bij `state`: `established`, `syn-sent`, `syn-recv`, `fin-wait-1`, `fin-wait-2`, `time-wait`, `close-wait`, `listening`.

> [!TIP] Een groot aantal sockets in `CLOSE-WAIT` duidt meestal op een applicatie die gesloten verbindingen niet netjes afsluit (`close()`), niet op een netwerkprobleem.

## Samenvatting en diepe TCP-diagnostiek

Bekijk snel de totale verdeling van sockets op de server:

```bash safe
ss -s
```

Inspecteer bij trage verbindingen de TCP-details zoals RTT, congestion control (`cubic` of `bbr`), `cwnd` en retransmits:

```bash safe
ss -tin dport = :443
```

## Veelgemaakte fouten

- **`sudo` vergeten bij `-p`:** zonder rootrechten laat `ss -tulnp` de kolom `Process` leeg voor services die onder `root` of een andere systeemgebruiker draaien.
- **Hoge `Recv-Q` bij `LISTEN` over het hoofd zien:** bij een `LISTEN`-socket toont `Recv-Q` het aantal voltooide verbindingen dat wacht om door de applicatie te worden geaccepteerd, en `Send-Q` de maximale backlog. Als `Recv-Q` gelijk is aan `Send-Q`, kan de applicatie het tempo van nieuwe verbindingen niet bijhouden.

---
id: lnx12-tc-traffic-control-bandbreedte-limiet
title: Bandbreedte beperken en netwerkvertraging simuleren met tc (Traffic Control)
category: linux
subcategory: Netwerk
description: Gebruik Linux tc met tbf en netem om uitgaande bandbreedte te begrenzen en latency, jitter of packet loss te simuleren voor applicatietests.
kind: procedure
platform: Linux (alle distributies)
difficulty: gevorderd
tech: [Linux, iproute2, tc, QoS, Networking]
tags: [tc, traffic-control, netem, tbf, qos, bandbreedte, latency]
wp: [B1-K2-W2, P2-K2-W1]
related: [lnx12-ethtool-ringbuffer-offloading-tuning, lnx12-ss-socket-statistieken-luisterpoorten, lnx12-iproute2-policy-routing-tables]
status: unverified
---
# Bandbreedte beperken en netwerkvertraging simuleren met tc (Traffic Control)

Met `tc` (Traffic Control) uit `iproute2` stuur je de manier waarop de Linux-kernel netwerkpakketten in wachtrijen (qdiscs) plaatst en verstuurt. Beheerders en ontwikkelaars gebruiken `tc` vooral voor twee praktische doelen: het begrenzen van uitgaande bandbreedte (shaping) zodat bijvoorbeeld back-ups een verbinding niet verzadigen, en het simuleren van slechte WAN-verbindingen (latency, jitter, packet loss) in een testomgeving met `netem`.

> [!WAARSCHUWING] `tc`-regels werken direct op het live netwerkverkeer van de gekozen interface. Een te lage limiet of 100% packet loss op je beheerinterface kan je SSH-sessie direct onbruikbaar maken.

## Stap 1: Huidige qdisc-configuratie bekijken

Controleer welke queueing discipline (qdisc) op een interface actief is:

```bash safe
tc qdisc show dev ens192
```

Voorbeelduitvoer op een standaard systeem:

```output
qdisc fq_codel 0: root refcnt 2 limit 10240p flows 1024 quantum 1514 target 5ms interval 100ms memory_limit 32Mb ecn drop_batch 64
```

## Scenario 1: Uitgaande bandbreedte beperken met `tbf`

Met het Token Bucket Filter (`tbf`) begrens je de maximale uitgaande snelheid op `ens192`, bijvoorbeeld op `50mbit`:

```bash change admin
sudo tc qdisc replace dev ens192 root tbf rate 50mbit burst 64kbit latency 50ms
```

Betekenis van de parameters:
- `rate 50mbit`: maximale aanhoudende doorvoer.
- `burst 64kbit`: toegestane korte piek (buffer in bytes/bits; moet groot genoeg zijn voor de snelheid en kernel-timer).
- `latency 50ms`: maximale tijd dat een pakket in de wachtrij mag wachten voordat het wordt gedropt.

## Scenario 2: Vertraging, jitter en packet loss simuleren met `netem`

Voor het testen van applicaties over een trage of instabiele WAN-verbinding gebruik je `netem` (Network Emulator). Voeg bijvoorbeeld `80ms` vertraging toe met `10ms` jitter en `1%` packet loss:

```bash change admin
sudo tc qdisc replace dev ens192 root netem delay 80ms 10ms distribution normal loss 1%
```

Wil je de simulatie tussentijds aanpassen zonder de qdisc eerst te verwijderen, gebruik dan `change`:

```bash change admin
sudo tc qdisc change dev ens192 root netem delay 150ms 20ms loss 0.5%
```

## Stap 2: Effect meten en statistieken bekijken

Controleer de actieve qdisc inclusief verwerkte en gedropte pakketten met `-s`:

```bash safe
tc -s qdisc show dev ens192
```

Meet het effect direct met `ping` (voor latency/loss) of `iperf3` (voor bandbreedtelimiet):

```bash safe
ping -c 10 10.10.10.1
```

## Stap 3: Regels weer verwijderen

Verwijder de aangepaste root-qdisc om terug te keren naar de standaard kernel-qdisc:

```bash change admin
sudo tc qdisc del dev ens192 root
```

## Veelgemaakte fouten

- **Verwachten dat `tc root` ook inkomend verkeer beperkt:** een standaard `root`-qdisc werkt uitsluitend op uitgaand verkeer (**egress**). Voor inkomend verkeer (**ingress**) is een `ingress`-qdisc met policer of omleiding naar een `ifb`-interface nodig.
- **`burst` te klein gekozen bij `tbf`:** op snelle links (100 Mbit/s of hoger) haalt `tbf` de ingestelde snelheid niet als `burst` te klein is; verhoog `burst` (bijvoorbeeld `64kbit` tot `256kbit` bij hogere snelheden).
- **Vergeten op te ruimen:** `tc`-regels verdwijnen bij een herstart, maar blijven actief zolang de server draait. Verwijder testregels altijd direct na de test met `tc qdisc del`.

---
id: lnx12-vrf-virtual-routing-forwarding-linux
title: Netwerkverkeer isoleren met Linux VRF (Virtual Routing and Forwarding)
category: linux
subcategory: Netwerk
description: Scheid beheer- en productieverkeer met een eigen routetabel per VRF in Linux met iproute2 en voer commando's gericht uit binnen een VRF.
kind: procedure
platform: Linux (kernel 4.3+)
difficulty: gevorderd
tech: [Linux, iproute2, VRF, Routing]
tags: [vrf, iproute2, routing, management-vrf, isolatie, linux]
wp: [B1-K2-W2, P2-K1-W2]
related: [lnx12-iproute2-policy-routing-tables, lnx12-linux-bridge-stp-vlan-filtering, lnx12-ss-socket-statistieken-luisterpoorten]
status: unverified
---
# Netwerkverkeer isoleren met Linux VRF (Virtual Routing and Forwarding)

Met VRF (Virtual Routing and Forwarding) maak je binnen één Linux-systeem meerdere volledig gescheiden Layer-3 routeringdomeinen aan. Elke VRF heeft een eigen routetabel en eigen interfaces. Een veelvoorkomende toepassing is een **management-VRF** (`vrf-mgmt`), zodat out-of-band beheerverkeer (zoals SSH, SNMP of monitoring) nooit mengt met productie- of klantverkeer — zelfs niet als de subnetten of default gateways overlappen.

## Hoe verschilt VRF van losse `ip rule`-regels?

Waar policy-based routing met `ip rule` per bronadres of markering werkt, bindt een VRF complete interfaces (en desgewenst processen/sockets) aan één eigen routetabel. Zodra een interface lid is van een VRF, worden alle routes van die interface automatisch in de VRF-tabel geplaatst in plaats van in `main`.

## Stap 1: Een VRF-interface aanmaken

Maak een VRF `vrf-mgmt` aan en koppel deze aan routetabelnummer `10` (controleer eerst of tabel `10` nog vrij is in `/etc/iproute2/rt_tables`):

```bash change admin
sudo ip link add vrf-mgmt type vrf table 10
sudo ip link set dev vrf-mgmt up
```

Voeg een onbereikbare fallback-route toe met hoge metric aan tabel `10`. Dit voorkomt dat verkeer dat geen route vindt in de VRF alsnog terugvalt op de algemene `main`-tabel:

```bash change admin
sudo ip route add table 10 unreachable default metric 4278198272
```

## Stap 2: Een netwerkinterface aan de VRF koppelen

Koppel de beheerinterface `ens224` aan `vrf-mgmt`, wijs een IP-adres toe en voeg de standaardgateway voor deze VRF toe:

```bash change admin
sudo ip link set dev ens224 master vrf-mgmt
sudo ip addr add 172.16.99.10/24 dev ens224
sudo ip link set dev ens224 up
sudo ip route add default via 172.16.99.1 dev ens224 table 10
```

## Stap 3: VRF-status en routetabel controleren

```bash safe
ip vrf show
ip route show vrf vrf-mgmt
```

Voorbeelduitvoer van `ip vrf show`:

```output
Name              Table
-----------------------
vrf-mgmt          10
```

Voorbeelduitvoer van `ip route show vrf vrf-mgmt`:

```output
default via 172.16.99.1 dev ens224
172.16.99.0/24 dev ens224 proto kernel scope link src 172.16.99.10
unreachable default metric 4278198272
```

## Stap 4: Commando's en services binnen een VRF uitvoeren

Een gewoon `ping`- of `curl`-commando gebruikt standaard de default VRF (`main`). Met `ip vrf exec` start je een proces binnen de context van `vrf-mgmt`:

```bash safe admin
sudo ip vrf exec vrf-mgmt ping -c 3 172.16.99.1
sudo ip vrf exec vrf-mgmt ss -tulnp
```

Voor services zoals `sshd` die op zowel de hoofd-VRF als in `vrf-mgmt` moeten kunnen luisteren, kun je sysctl-parameters inschakelen zodat niet-gebonden sockets ook VRF-verkeer accepteren:

```bash change admin
sudo sysctl -w net.ipv4.tcp_l3mdev_accept=1
sudo sysctl -w net.ipv4.udp_l3mdev_accept=1
```

> [!INFO] Wil je een service uitsluitend in één VRF draaien (bijvoorbeeld een aparte `sshd`-instantie voor beheer), start de service dan via een systemd-unit met `ExecStart=/usr/sbin/ip vrf exec vrf-mgmt ...` in plaats van `tcp_l3mdev_accept=1` globaal aan te zetten.

## Veelgemaakte fouten

- **Geen `unreachable default` in de VRF-tabel:** zonder deze regel zoekt de kernel bij een ontbrekende route in tabel `10` verder in `main`, waardoor isolatie doorbroken wordt.
- **`ping` werkt niet vanaf de prompt:** vergeet `ip vrf exec vrf-mgmt` (of `ping -I vrf-mgmt`) niet bij het testen vanaf de host zelf.
- **VRF-module ontbreekt:** op minimale kernels moet de kernelmodule `vrf` geladen zijn (`sudo modprobe vrf`). Controleer foutmeldingen met `ip link add` als `Operation not supported` verschijnt.
