---
id: linux-systemd-networkd-configureren
title: Netwerkconfiguratie met systemd-networkd (.network-bestanden en networkctl)
category: netwerken
subcategory: Linux netwerkconfiguratie
description: Laat zien hoe je met systemd-networkd een vast IP-adres of DHCP instelt via .network-bestanden en hoe je de status controleert met networkctl.
kind: procedure
platform: Linux (systemd)
difficulty: gemiddeld
tech: [Netwerken, Linux, systemd, IPv4]
tags: [systemd-networkd, networkctl, network-bestand, statisch-ip, dhcp, linux, server, netwerkconfiguratie, match]
wp: [B1-K2-W2, P2-K2-W2]
status: general
source: Linux man-pages | https://man7.org/linux/man-pages/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een server zonder NetworkManager een vaste netwerkconfiguratie geven die bij elke start hetzelfde is.

## Configuratiebestand

Maak `/etc/systemd/network/10-lan.network`:

```ini
[Match]
Name=enp1s0

[Network]
Address=192.0.2.10/24
Gateway=192.0.2.1
DNS=192.0.2.53
Domains=example.local
```

Voor DHCP vervang je de `[Network]`-regels door:

```ini
[Network]
DHCP=yes
```

Bestanden worden op naam (alfabetisch) verwerkt; het eerste bestand waarvan de `[Match]` past, wint. Daarom het nummer vooraan.

## Activeren

```bash
sudo systemctl enable --now systemd-networkd
sudo networkctl reload
networkctl list
networkctl status enp1s0
```

`networkctl list` toont per interface de status: `routable` betekent dat er een adres en een route zijn, `configuring` dat er nog iets mist (vaak DHCP).

## Let op

- Draai niet tegelijk NetworkManager en systemd-networkd op dezelfde interface. Ze overschrijven elkaars instellingen.
- Werk je op afstand, houd dan een console of out-of-band-toegang achter de hand voor als het adres niet goed komt.

## Controle achteraf

- Controleer met `ip -br address` en `ip route` het adres en de standaardroute.
- Test de gateway en DNS met `ping -c 2 192.0.2.1` en `resolvectl query www.example.com`.
- Herstart de server en controleer dat de configuratie blijft.
---
id: linux-netplan-statisch-ip-vlan
title: Netplan op Ubuntu: vast IP-adres, DNS en een VLAN-interface instellen
category: netwerken
subcategory: Linux netwerkconfiguratie
description: Legt uit hoe je op Ubuntu met een Netplan-YAML-bestand een vast adres, standaardroute, DNS en een 802.1Q-VLAN instelt en veilig toepast met netplan try.
kind: procedure
platform: Ubuntu Server
difficulty: gemiddeld
tech: [Netwerken, Linux, Ubuntu, VLAN, YAML]
tags: [netplan, ubuntu, yaml, statisch-ip, vlan, 802-1q, netplan-try, standaardroute, dns]
wp: [B1-K2-W2, P2-K2-W2]
status: general
source: Linux man-pages | https://man7.org/linux/man-pages/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Ubuntu-server een vast adres geven in het servernetwerk en een tweede adres in een getagd VLAN, zonder het risico jezelf buiten te sluiten.

## Configuratie

Bewerk `/etc/netplan/01-netcfg.yaml` (inspringen met spaties, geen tabs):

```yaml
network:
  version: 2
  renderer: networkd
  ethernets:
    enp1s0:
      addresses: [192.0.2.10/24]
      routes:
        - to: default
          via: 192.0.2.1
      nameservers:
        addresses: [192.0.2.53]
        search: [example.local]
  vlans:
    vlan20:
      id: 20
      link: enp1s0
      addresses: [198.51.100.10/24]
```

Geef het bestand beperkte rechten, want Netplan waarschuwt anders:

```bash
sudo chmod 600 /etc/netplan/01-netcfg.yaml
```

## Veilig toepassen

```bash
sudo netplan generate
sudo netplan try
```

`netplan try` past de configuratie toe en draait hem na 120 seconden terug, tenzij je op Enter drukt. Bevestig alleen als je nog verbinding hebt. Daarna is `sudo netplan apply` niet meer nodig.

## Veelvoorkomende fouten

- Oude notatie `gateway4:`: werkt nog op oudere versies, maar geeft een waarschuwing. Gebruik `routes` met `to: default`.
- Het VLAN werkt niet: de switchpoort is een access-poort in plaats van een trunk met VLAN 20 getagd.

## Controle achteraf

- `ip -d link show vlan20` toont `vlan protocol 802.1Q id 20`.
- `ip route` toont de standaardroute via 192.0.2.1.
- Ping een adres in VLAN 20 om de tagging te bevestigen.
---
id: linux-systemd-resolved-resolvectl
title: DNS op Linux onderzoeken met systemd-resolved en resolvectl
category: netwerken
subcategory: DNS troubleshooting
description: Legt uit hoe systemd-resolved DNS-vragen afhandelt via de stub op 127.0.0.53, hoe je per interface ziet welke DNS-server wordt gebruikt en hoe je de cache leegt.
kind: troubleshooting
platform: Linux (systemd)
difficulty: gemiddeld
tech: [Netwerken, Linux, DNS, systemd]
tags: [systemd-resolved, resolvectl, 127-0-0-53, stub-resolver, dns-cache, resolv-conf, routing-domain, linux, dns]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: Linux man-pages | https://man7.org/linux/man-pages/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen waarom `/etc/resolv.conf` alleen `127.0.0.53` toont, en vinden welke DNS-server echt wordt gevraagd.

## Hoe het werkt

Programma's sturen DNS-vragen naar de lokale stub op `127.0.0.53`. Die stuurt ze door naar de DNS-servers die per interface zijn ingesteld (via DHCP, Netplan, NetworkManager of VPN) en bewaart antwoorden in een cache.

## Commando's

```bash
resolvectl status
resolvectl query www.example.com
resolvectl query -t MX example.com
resolvectl statistics
sudo resolvectl flush-caches
```

`resolvectl status` toont per interface de **Current DNS Server** en de **DNS Domain**. Een domein met een tilde, zoals `~example.local`, is een routing-domein: vragen voor die namen gaan alleen naar de DNS-server van die interface. Zo werkt split DNS bij VPN's.

## Vergelijken met een directe vraag

```bash
dig @127.0.0.53 www.example.com +short
dig @192.0.2.53 www.example.com +short
```

Verschillen de antwoorden, dan zit het probleem in de cache of de routering tussen interfaces.

## Veelvoorkomende fouten

- Een script schrijft `/etc/resolv.conf` handmatig over; dat wordt bij de volgende netwerkwijziging teruggezet.
- Interne namen werken niet via de VPN: de VPN-interface heeft geen routing-domein, dus de vraag gaat naar de gewone DNS-server.

## Controle achteraf

- Na het legen van de cache moet `resolvectl statistics` een lagere cachegrootte tonen.
- `resolvectl query` op een interne naam moet via de verwachte interface en server lopen.
---
id: linux-nftables-basisfirewall-server
title: Sjabloon: basisfirewall voor een Linux-server met nftables
category: netwerken
subcategory: Firewall
description: Een beproefd nftables-sjabloon voor een server met standaard blokkeren, toegestane retourverkeer, ICMP, SSH alleen vanaf het beheersubnet en webverkeer, inclusief veilig laden en controleren.
kind: template
platform: Linux (nftables)
difficulty: gevorderd
tech: [Netwerken, Linux, nftables, Firewall]
tags: [nftables, nft, firewall, sjabloon, inet-filter, default-drop, ct-state, ssh, server-hardening]
wp: [B1-K2-W2, P2-K2-W2]
status: general
source: Linux man-pages | https://man7.org/linux/man-pages/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een server alleen bereikbaar maken voor de diensten die hij aanbiedt, met één leesbaar bestand dat voor IPv4 en IPv6 tegelijk geldt.

## Sjabloon /etc/nftables.conf

```text
#!/usr/sbin/nft -f
flush ruleset

table inet filter {
  set beheer4 {
    type ipv4_addr; flags interval
    elements = { 10.10.10.0/24 }
  }

  chain input {
    type filter hook input priority 0; policy drop;
    ct state established,related accept
    ct state invalid drop
    iif "lo" accept
    ip protocol icmp accept
    ip6 nexthdr ipv6-icmp accept
    tcp dport 22 ip saddr @beheer4 accept
    tcp dport { 80, 443 } accept
    counter comment "geweigerd door policy"
  }

  chain forward {
    type filter hook forward priority 0; policy drop;
  }

  chain output {
    type filter hook output priority 0; policy accept;
  }
}
```

- ICMPv6 moet open: zonder Neighbor Discovery werkt IPv6 niet.
- De `counter` aan het eind telt wat de policy weigert.

## Veilig laden

```bash
sudo nft -c -f /etc/nftables.conf
sudo nft -f /etc/nftables.conf
sudo systemctl enable nftables
```

`-c` controleert alleen de syntax. Laad de regels op afstand alleen terwijl je een tweede SSH-sessie open hebt.

## Controle achteraf

- `sudo nft list ruleset` toont de geladen regels.
- Test SSH vanaf een beheeradres (lukt) en vanaf een ander adres (lukt niet).
- Test poort 443 vanaf een client met `curl -I https://<server>`.
---
id: linux-firewalld-zones-firewall-cmd
title: firewalld-zones en diensten beheren met firewall-cmd
category: netwerken
subcategory: Firewall
description: Legt uit hoe firewalld met zones werkt en hoe je met firewall-cmd diensten, poorten en bronnetwerken toestaat, het verschil tussen runtime en permanent, en hoe je de configuratie controleert.
kind: command
platform: RHEL, Rocky Linux, Fedora
difficulty: gemiddeld
tech: [Netwerken, Linux, firewalld, Firewall]
tags: [firewalld, firewall-cmd, zone, permanent, runtime, rich-rule, service, rhel, rocky-linux]
wp: [B1-K2-W2, P2-K2-W2]
status: general
source: Linux man-pages | https://man7.org/linux/man-pages/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een RHEL-achtige server openzetten voor een nieuwe dienst, zonder de firewall uit te zetten.

## Zones

Een zone is een set regels. Elke interface of elk bronnetwerk valt in één zone. `public` is meestal de standaard; `internal` en `trusted` zijn ruimer.

```bash
sudo firewall-cmd --state
sudo firewall-cmd --get-active-zones
sudo firewall-cmd --zone=public --list-all
```

## Diensten en poorten toestaan

```bash
sudo firewall-cmd --permanent --zone=public --add-service=https
sudo firewall-cmd --permanent --zone=public --add-port=8443/tcp
sudo firewall-cmd --reload
```

## Alleen vanaf een bronnetwerk

```bash
sudo firewall-cmd --permanent --zone=public \
  --add-rich-rule='rule family="ipv4" source address="10.10.10.0/24" service name="ssh" accept'
sudo firewall-cmd --permanent --zone=public --remove-service=ssh
sudo firewall-cmd --reload
```

## Runtime en permanent

| Zonder `--permanent` | Met `--permanent` |
| --- | --- |
| Direct actief, weg na herstart of reload | Pas actief na `--reload`, blijft bewaard |

Test een regel eerst zonder `--permanent`. Werkt hij, sla hem dan op met `sudo firewall-cmd --runtime-to-permanent`.

## Controle achteraf

- `sudo firewall-cmd --zone=public --list-all` toont de nieuwe dienst of regel.
- Test de poort vanaf een andere machine.
- Herstart `firewalld` en controleer dat de regel blijft staan.
---
id: linux-ufw-eenvoudige-firewall
title: ufw: een eenvoudige firewall op Ubuntu instellen zonder jezelf buiten te sluiten
category: netwerken
subcategory: Firewall
description: Laat zien hoe je met ufw standaardbeleid instelt, SSH alleen vanaf het beheernetwerk toestaat, webverkeer openzet, regels verwijdert en logging inschakelt.
kind: command
platform: Ubuntu, Debian
difficulty: beginner
tech: [Netwerken, Linux, ufw, Firewall]
tags: [ufw, firewall, ubuntu, ssh, default-deny, ufw-status, logging, regels, server]
wp: [B1-K1-W3, B1-K2-W2]
status: general
source: Linux man-pages | https://man7.org/linux/man-pages/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een kleine Ubuntu-server snel beveiligen met een leesbare firewall.

## Volgorde is belangrijk

Sta SSH toe **voordat** je de firewall aanzet, anders verbreekt je eigen sessie.

```bash
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow from 10.10.10.0/24 to any port 22 proto tcp
sudo ufw allow 443/tcp
sudo ufw enable
```

## Bekijken en verwijderen

```bash
sudo ufw status verbose
sudo ufw status numbered
sudo ufw delete 2
```

Verwijder op nummer, maar kijk eerst met `status numbered`: de nummers schuiven op na elke verwijdering.

## Logging

```bash
sudo ufw logging on
sudo tail -f /var/log/ufw.log
```

Geblokkeerde pakketten verschijnen met `[UFW BLOCK]`, met bronadres en poort.

## Let op

- Docker maakt eigen iptables-regels en kan poorten publiceren langs ufw heen. Controleer containerpoorten apart.
- ufw is een vereenvoudigde laag; voor complexe regels (NAT, meerdere interfaces) is nftables duidelijker.

## Controle achteraf

- Test vanaf een adres buiten het beheernetwerk dat SSH wordt geweigerd.
- Controleer dat poort 443 wel bereikbaar is met `curl -I https://<server>`.
