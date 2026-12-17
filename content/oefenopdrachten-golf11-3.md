---
id: oefen-cisco-ipv6-slaac
title: Oefenopdracht: IPv6-adressering met SLAAC op een routerinterface inrichten
category: oefenopdrachten
subcategory: cisco
description: De student activeert IPv6-routing, kent een prefix toe aan een routerinterface en controleert het adres dat een pc zelf vormt.
kind: template
platform: Cisco IOS
difficulty: gemiddeld
tech: [Cisco IOS, IPv6, SLAAC]
tags: [oefenopdracht, oefening, cisco, ipv6, slaac, router-advertisement, ipv6-unicast-routing]
labs: [Cisco Packet Tracer (.pkt-bestand), Cisco-router met een LAN-interface, Windows 11 client VM of pc in Packet Tracer]
wp: [B1-K1-W2]
status: general
source: Cisco | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je richt een routerinterface in met een IPv6-prefix, zodat een pc op het LAN zelf een adres vormt via SLAAC (stateless address autoconfiguration).

## De opdracht

Gebruik het documentatieprefix 2001:db8:10:1::/64 voor het LAN.

1. Schakel IPv6-routing in en geef de LAN-interface een adres:

```cisco change
configure terminal
ipv6 unicast-routing
interface GigabitEthernet0/0
 ipv6 address 2001:db8:10:1::1/64
 no shutdown
end
```

2. Zet de netwerkkaart van de pc op automatische IPv6-configuratie. In Packet Tracer kies je bij IPv6 Configuration de optie Automatic.
3. Lees op de router de interfacegegevens uit en zoek de regel over Router Advertisements:

```cisco safe
show ipv6 interface GigabitEthernet0/0
show ipv6 interface brief
```

4. Lees op de pc het gevormde adres uit met `ipconfig` en noteer prefix en interface-ID.
5. Ping vanaf de pc het routeradres 2001:db8:10:1::1.

## Beoordelingscriteria

- `ipv6 unicast-routing` staat in de running-config.
- De pc heeft een adres binnen 2001:db8:10:1::/64 zonder dat je het handmatig hebt ingevoerd.
- Je legt uit dat de router de prefix aankondigt in een Router Advertisement en de pc zelf de interface-ID kiest.
- Je noemt dat Windows 11 standaard een willekeurige interface-ID gebruikt en geen EUI-64.

## Verwachte uitkomst

Een router die de prefix aankondigt, een pc met een eigen globaal IPv6-adres en een geslaagde ping, met de uitvoer van de controlecommando's.

## Controle achteraf

| Controle | Verwacht resultaat |
|---|---|
| `show ipv6 interface brief` | De interface toont het adres 2001:db8:10:1::1 en de status up |
| `ipconfig` op de pc | Een IPv6-adres met prefix 2001:db8:10:1:: en de router als standaardgateway |
| Ping naar de router | Antwoord zonder pakketverlies |

Zonder `ipv6 unicast-routing` stuurt de router geen Router Advertisements en blijft de pc alleen met een link-local adres (fe80::) achter.
---
id: oefen-cisco-snmpv3-monitoring
title: Oefenopdracht: SNMPv3 met authenticatie en versleuteling instellen op een switch
category: oefenopdrachten
subcategory: cisco
description: De student maakt een SNMPv3-groep en gebruiker aan op een switch en test het uitlezen vanaf een beheerstation.
kind: template
platform: Cisco IOS
difficulty: gevorderd
tech: [Cisco IOS, SNMPv3, net-snmp]
tags: [oefenopdracht, oefening, cisco, snmp, snmpv3, authpriv, monitoring, beheerstation]
labs: [Cisco-switch met beheer-IP, Linux VM met net-snmp-tools als beheerstation, Adressenplan]
wp: [B1-K3-W1]
status: general
source: Cisco | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je stelt SNMPv3 in met authenticatie en versleuteling, zodat een beheerstation de switch veilig kan uitlezen. SNMPv1 en v2c sturen de community-string leesbaar over het netwerk; v3 doet dat niet.

## De opdracht

1. Maak een view, een groep met beveiligingsniveau priv en een gebruiker. Kies twee verschillende wachtwoorden van minimaal acht tekens en noteer ze niet in het verslag.

```cisco change
configure terminal
snmp-server view OEFEN-VIEW iso included
snmp-server group OEFEN-GROEP v3 priv read OEFEN-VIEW
snmp-server user beheerder OEFEN-GROEP v3 auth sha <wachtwoord> priv aes 128 <wachtwoord>
end
```

2. Controleer de groep en de gebruiker op de switch:

```cisco safe
show snmp group
show snmp user
```

3. Lees vanaf het beheerstation de systeemnaam uit (OID 1.3.6.1.2.1.1.5.0):

```bash safe
snmpget -v3 -l authPriv -u beheerder -a SHA -A <wachtwoord> -x AES -X <wachtwoord> 192.0.2.10 1.3.6.1.2.1.1.5.0
```

4. Herhaal de opdracht met een fout wachtwoord en noteer de foutmelding.

## Beoordelingscriteria

- De groep gebruikt beveiligingsniveau priv en de gebruiker SHA en AES.
- De uitlezing vanaf het beheerstation geeft de hostname van de switch terug.
- Je legt uit waarom de gebruiker niet in de running-config verschijnt: SNMPv3-gebruikers staan niet in de zichtbare configuratie.
- Je legt het verschil uit tussen noAuthNoPriv, authNoPriv en authPriv.

## Verwachte uitkomst

Een switch die alleen via SNMPv3 met authenticatie en versleuteling te bevragen is, plus het verslag met de uitvoer van `show snmp user` en de geslaagde en mislukte test.

## Controle achteraf

| Controle | Verwacht resultaat |
|---|---|
| `show snmp user` | De gebruiker beheerder met groep OEFEN-GROEP en SHA/AES |
| `snmpget` met juiste gegevens | De hostname van de switch |
| `snmpget` met fout wachtwoord | Een authenticatiefout, geen waarde |

Staan er ook community-strings in de configuratie, verwijder die dan met `no snmp-server community <naam>`.
---
id: oefen-cisco-portfast-bpdu-guard
title: Oefenopdracht: PortFast en BPDU Guard instellen op access-poorten
category: oefenopdrachten
subcategory: cisco
description: De student beschermt eindpoorten met PortFast en BPDU Guard en laat zien wat er gebeurt als er een switch wordt aangesloten.
kind: template
platform: Cisco IOS
difficulty: gemiddeld
tech: [Cisco IOS, Spanning Tree, PortFast, BPDU Guard]
tags: [oefenopdracht, oefening, cisco, portfast, bpdu-guard, spanning-tree, err-disabled, access-poort]
labs: [Cisco Packet Tracer (.pkt-bestand), Twee Cisco-switches en een pc, Console- of SSH-toegang]
wp: [B1-K1-W2]
status: general
source: Cisco | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je zorgt dat poorten voor pc's direct doorschakelen (PortFast) en dat een poort zichzelf uitschakelt zodra er een BPDU binnenkomt (BPDU Guard). Zo kan niemand per ongeluk een extra switch aansluiten en de spanning tree verstoren.

## De opdracht

1. Stel de eindpoorten in op switch 1:

```cisco change
configure terminal
interface range GigabitEthernet0/1 - 2
 switchport mode access
 spanning-tree portfast
 spanning-tree bpduguard enable
end
```

2. Controleer de instelling:

```cisco safe
show spanning-tree interface GigabitEthernet0/1 portfast
show running-config interface GigabitEthernet0/1
```

3. Sluit een pc aan op Gi0/1 en controleer dat de poort direct forwarding is.
4. Verbind nu een tweede switch met poort Gi0/2 en kijk naar de logmelding en de poortstatus:

```cisco safe
show interfaces status err-disabled
```

5. Herstel de poort nadat je de tweede switch hebt losgekoppeld:

```cisco change
configure terminal
interface GigabitEthernet0/2
 shutdown
 no shutdown
end
```

## Beoordelingscriteria

- PortFast en BPDU Guard staan alleen op access-poorten voor eindapparaten, niet op uplinks tussen switches.
- Je laat de melding over BPDU Guard en de status err-disabled zien.
- Je herstelt de poort correct en legt uit waarom je de poort eerst uit en dan weer aan zet.

## Verwachte uitkomst

Beschermde access-poorten, een verslag van de err-disabled poort na aansluiting van een switch en het herstel daarna.

## Controle achteraf

| Controle | Verwacht resultaat |
|---|---|
| `show spanning-tree interface Gi0/1 portfast` | PortFast is ingeschakeld |
| Poort met aangesloten switch | Status err-disabled |
| Poort na `shutdown` en `no shutdown` | Weer connected, zodra er geen switch meer aan hangt |

Zet PortFast nooit op een poort naar een andere switch: de poort slaat dan de controle op lussen over.
---
id: oefen-cisco-dhcp-snooping
title: Oefenopdracht: Een rogue DHCP-server tegenhouden met DHCP snooping
category: oefenopdrachten
subcategory: cisco
description: De student markeert de vertrouwde uplink en controleert dat een tweede DHCP-server geen adressen meer uitdeelt.
kind: template
platform: Cisco IOS
difficulty: gevorderd
tech: [Cisco IOS, DHCP snooping, VLAN]
tags: [oefenopdracht, oefening, cisco, dhcp-snooping, rogue-dhcp, trust, binding-tabel, layer-2-beveiliging]
labs: [Cisco Packet Tracer (.pkt-bestand), Switch met drie poorten in VLAN 10, Legitieme DHCP-server, Tweede DHCP-server als rogue, Windows 11 client VM]
wp: [B1-K2-W2]
status: general
source: Cisco | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je beschermt een VLAN tegen een ongewenste DHCP-server. Met DHCP snooping accepteert de switch DHCP-antwoorden alleen op poorten die je als vertrouwd (trusted) markeert.

## De opdracht

Opzet: Gi0/1 naar de legitieme DHCP-server, Gi0/2 naar de rogue server, Gi0/3 naar een pc. Alles zit in VLAN 10.

1. Laat eerst zien dat het probleem bestaat: configureer op beide servers een pool met een eigen adresbereik, vraag op de pc een adres aan en noteer welke server antwoordt.
2. Schakel snooping in en markeer de poort van de legitieme server als trusted:

```cisco change
configure terminal
ip dhcp snooping
ip dhcp snooping vlan 10
interface GigabitEthernet0/1
 ip dhcp snooping trust
end
```

3. Vraag op de pc opnieuw een adres aan. Op Windows gebruik je:

```powershell
ipconfig /release
ipconfig /renew
```

4. Controleer de snooping-status en de binding-tabel:

```cisco safe
show ip dhcp snooping
show ip dhcp snooping binding
```

## Beoordelingscriteria

- Alleen de poort naar de legitieme server staat op trust; alle andere poorten blijven untrusted.
- De pc krijgt een adres uit de pool van de legitieme server.
- De binding-tabel toont het MAC-adres, het uitgedeelde adres, het VLAN en de poort van de pc.
- Je legt uit dat een uplink naar een andere switch of naar de DHCP-server ook trusted moet zijn.

## Verwachte uitkomst

Een VLAN waarin alleen de legitieme DHCP-server adressen uitdeelt, en een verslag met de situatie voor en na het inschakelen van snooping.

## Controle achteraf

| Controle | Verwacht resultaat |
|---|---|
| `show ip dhcp snooping` | Snooping aan voor VLAN 10, Gi0/1 als trusted |
| `ipconfig` op de pc | Adres uit het bereik van de legitieme server |
| `show ip dhcp snooping binding` | Een regel voor de pc op Gi0/3 |

Staat de legitieme server achter een andere switch, dan zijn DHCP-offers geblokkeerd zolang de uplink niet trusted is.
---
id: oefen-cisco-wachtwoordherstel-oefening
title: Oefenopdracht: Toegang tot een router herstellen via het config-register in een lab
category: oefenopdrachten
subcategory: cisco
description: De student voert in een labomgeving een wachtwoordherstel uit en zet het config-register weer terug.
kind: template
platform: Cisco IOS
difficulty: gevorderd
tech: [Cisco IOS, ROMMON, config-register]
tags: [oefenopdracht, oefening, cisco, wachtwoordherstel, rommon, config-register, confreg, console]
labs: [Cisco-router in een lab zonder productiedata, Consolekabel en terminalprogramma, Cisco Packet Tracer (.pkt-bestand) als alternatief]
wp: [B1-K2-W1]
status: general
source: Cisco | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je leert hoe een router weer toegankelijk wordt als het enable-wachtwoord kwijt is, en waarom dit fysieke toegang vereist. Voer dit alleen uit op een eigen labrouter, nooit op een router van een klant of productienetwerk.

## De opdracht

De stappen gelden voor klassieke Cisco-routers met IOS. Andere modellen hebben een afwijkende procedure.

1. Stel eerst een bekend enable secret in, sla de configuratie op en vergeet het wachtwoord.
2. Sluit de console aan, herstart de router en onderbreek het opstarten met de break-toets (meestal Ctrl+Break) tot je de prompt `rommon 1 >` ziet.
3. Laat de router bij de volgende start de opgeslagen configuratie overslaan:

```text
rommon 1 > confreg 0x2142
rommon 2 > reset
```

4. Beantwoord de setup-vraag met `no`, ga naar de privileged modus en laad de oude configuratie zonder haar te wissen:

```cisco change
enable
copy startup-config running-config
configure terminal
enable secret <wachtwoord>
config-register 0x2102
end
copy running-config startup-config
```

5. Controleer het register en herstart de router:

```cisco safe
show version | include register
reload
```

> [!WAARSCHUWING] Gebruik hier nooit `erase startup-config` of `write erase`. Daarmee verlies je de volledige configuratie in plaats van alleen het wachtwoord.

## Beoordelingscriteria

- De configuratie blijft behouden en alleen het enable secret is vervangen.
- Het config-register staat na afloop weer op 0x2102.
- Je legt uit dat dit mogelijk is door fysieke toegang en dat een afgesloten ruimte daarom een beveiligingsmaatregel is.

## Verwachte uitkomst

Een router met een nieuw enable secret, een intacte configuratie en het standaard config-register, plus een verslag van de stappen.

## Controle achteraf

| Controle | Verwacht resultaat |
|---|---|
| `show version` | Configuration register is 0x2102 |
| Inloggen na `reload` | Het nieuwe enable secret werkt |
| `show running-config` | Interfaces en routes zijn nog aanwezig |
---
id: oefen-lnx-apt-pakketbeheer
title: Oefenopdracht: Pakketten zoeken, installeren en verwijderen met apt
category: oefenopdrachten
subcategory: linux
description: De student installeert een pakket, bekijkt de herkomst met apt policy en verwijdert het inclusief configuratie.
kind: template
platform: Debian / Ubuntu
difficulty: beginner
tech: [apt, dpkg, Debian, Ubuntu]
tags: [oefenopdracht, oefening, linux, apt, pakketbeheer, apt-policy, purge, dpkg]
labs: [Ubuntu of Debian VM met internettoegang, Gebruiker met sudo-rechten]
wp: [B1-K1-W3]
status: general
source: Debian | https://www.debian.org/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je leert software beheren met apt: zoeken, installeren, de herkomst nagaan en volledig verwijderen, inclusief configuratiebestanden.

## De opdracht

Gebruik nginx als oefenpakket op een lab-VM.

1. Ververs de pakketlijsten en zoek het pakket:

```bash safe
sudo apt update
apt search nginx
apt show nginx
```

2. Installeer het pakket en bekijk uit welke bron en met welke versie het komt:

```bash change
sudo apt install nginx
apt policy nginx
```

3. Controleer welke bestanden het pakket heeft geplaatst:

```bash safe
dpkg -l nginx
dpkg -L nginx | head -20
ls /etc/nginx
```

4. Verwijder het pakket zonder de configuratie en kijk wat er blijft staan:

```bash change
sudo apt remove nginx
ls /etc/nginx
dpkg -l nginx
```

5. Verwijder nu ook de configuratie:

```bash change
sudo apt purge nginx
sudo apt autoremove
```

> [!WAARSCHUWING] `apt purge` verwijdert ook je eigen aanpassingen in /etc voor dit pakket. Maak vooraf een kopie als je ze later nodig hebt.

## Beoordelingscriteria

- Je laat het verschil zien tussen `remove` (configuratie blijft, status rc in dpkg) en `purge` (alles weg).
- Je leest uit `apt policy` de geïnstalleerde en de beschikbare versie en de bron af.
- Je legt uit waarom `apt update` en `apt upgrade` twee verschillende handelingen zijn.

## Verwachte uitkomst

Een VM zonder nginx en zonder /etc/nginx, en een verslag met de uitvoer van `apt policy`, `dpkg -l` na `remove` en na `purge`.

## Controle achteraf

| Controle | Verwacht resultaat |
|---|---|
| `dpkg -l nginx` na `remove` | Status rc: verwijderd, configuratie aanwezig |
| `ls /etc/nginx` na `purge` | Map bestaat niet meer |
| `apt policy nginx` na `purge` | Geïnstalleerd: (geen) |
---
id: oefen-lnx-dnf-history-terugdraaien
title: Oefenopdracht: Een pakketwijziging terugdraaien met dnf history
category: oefenopdrachten
subcategory: linux
description: De student zoekt een transactie op in de dnf-historie en maakt deze ongedaan.
kind: template
platform: RHEL / Fedora / AlmaLinux
difficulty: gemiddeld
tech: [dnf, RPM, Fedora, AlmaLinux]
tags: [oefenopdracht, oefening, linux, dnf, history, undo, terugdraaien, pakketbeheer]
labs: [AlmaLinux, Rocky Linux of Fedora VM met internettoegang, Gebruiker met sudo-rechten]
wp: [B1-K1-W3]
status: general
source: Fedora Project | https://fedoraproject.org/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Dnf bewaart elke pakkettransactie in een historie. Je leert die historie lezen en een installatie ongedaan maken zonder handmatig pakketnamen op te zoeken.

## De opdracht

Gebruik het kleine pakket tree als oefening op een lab-VM.

1. Installeer het pakket en bekijk de historie:

```bash change
sudo dnf install tree
sudo dnf history
```

2. Zoek het ID van je installatie bovenaan de lijst en bekijk de details. Vervang `<ID>` door dat nummer:

```bash safe
sudo dnf history info <ID>
```

3. Maak de transactie ongedaan:

```bash change
sudo dnf history undo <ID>
```

4. Controleer dat het pakket weg is en dat er een nieuwe transactie in de historie staat:

```bash safe
rpm -q tree
sudo dnf history
```

5. Beschrijf in je verslag het verschil tussen `history undo <ID>` (draait één transactie terug) en `history rollback <ID>` (draait alles terug wat na dat ID is gebeurd).

> [!WAARSCHUWING] Gebruik `rollback` niet op een systeem waar je na het gekozen ID nog andere updates hebt gedaan zonder eerst de lijst te lezen: het kan veel meer wijzigen dan je verwacht.

## Beoordelingscriteria

- Je gebruikt het juiste transactie-ID uit `dnf history`.
- Na `undo` meldt `rpm -q tree` dat het pakket niet is geïnstalleerd.
- Je legt uit dat het terugdraaien van een update kan mislukken als de oude versie niet meer in de repository staat.

## Verwachte uitkomst

Een VM waarop tree is geïnstalleerd en weer verwijderd, met een historie van twee transacties en een verslag van je keuzes.

## Controle achteraf

| Controle | Verwacht resultaat |
|---|---|
| `sudo dnf history` | Een Install-transactie en daarna een Removed-transactie |
| `rpm -q tree` | package tree is not installed |
| `sudo dnf history info <ID>` | Toont het pakket en de gebruiker die het uitvoerde |
---
id: oefen-lnx-ssh-sleutels
title: Oefenopdracht: Inloggen met een SSH-sleutelpaar in plaats van een wachtwoord
category: oefenopdrachten
subcategory: linux
description: De student maakt een sleutelpaar, plaatst de publieke sleutel op de server en test de aanmelding.
kind: template
platform: Linux
difficulty: gemiddeld
tech: [OpenSSH, ssh-keygen, ssh-copy-id]
tags: [oefenopdracht, oefening, linux, ssh, sleutelpaar, ed25519, authorized-keys, ssh-copy-id]
labs: [Twee Linux VM's of een Windows 11 client met OpenSSH en een Linux-server, Gebruiker student op de server]
wp: [B1-K2-W1]
status: general
source: OpenSSH | https://www.openssh.com/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je meldt je aan op een server met een sleutelpaar. Een sleutel is lastiger te raden of te onderscheppen dan een wachtwoord en je kunt de toegang per sleutel intrekken.

## De opdracht

Gebruik 192.0.2.20 als serveradres en student als gebruikersnaam.

1. Maak op de client een sleutelpaar. Stel een passphrase in wanneer het commando erom vraagt:

```bash change
ssh-keygen -t ed25519 -C "oefenopdracht"
```

2. Kopieer de publieke sleutel naar de server. Je meldt je hierbij nog met je wachtwoord aan:

```bash change
ssh-copy-id -i ~/.ssh/id_ed25519.pub student@192.0.2.20
```

3. Meld je aan met de sleutel en lees de uitvoer van de verbinding:

```bash safe
ssh -v -i ~/.ssh/id_ed25519 student@192.0.2.20
```

4. Controleer op de server de rechten van de map en het bestand met de toegestane sleutels:

```bash safe
ls -ld ~/.ssh
ls -l ~/.ssh/authorized_keys
```

5. Beschrijf welk van de twee bestanden publiek en welk privé is.

## Beoordelingscriteria

- De bestanden id_ed25519 (privé) en id_ed25519.pub (publiek) bestaan op de client.
- De map ~/.ssh op de server heeft modus 700 en authorized_keys modus 600; te ruime rechten laten sshd de sleutel negeren.
- In de uitvoer van `ssh -v` staat dat de publieke sleutel is aangeboden en geaccepteerd.
- De privésleutel wordt nergens gekopieerd, gemaild of in het verslag geplakt.

## Verwachte uitkomst

Een aanmelding op de server zonder het accountwachtwoord (alleen de passphrase van de sleutel), plus een verslag met de uitvoer van de controles.

## Controle achteraf

| Controle | Verwacht resultaat |
|---|---|
| `ssh student@192.0.2.20` | Vraagt om de passphrase van de sleutel, niet om het serverwachtwoord |
| `ls -l ~/.ssh/authorized_keys` | Bestand van student met modus -rw------- |
| `ssh -v` | Regel met Authenticated met publickey |
---
id: oefen-lnx-sshd-config-harden
title: Oefenopdracht: Root-login en wachtwoordaanmelding uitschakelen in sshd_config
category: oefenopdrachten
subcategory: linux
description: De student past de SSH-serverconfiguratie aan, test met sshd -t en controleert dat een tweede sessie blijft werken.
kind: template
platform: Linux
difficulty: gevorderd
tech: [OpenSSH, sshd_config, systemd]
tags: [oefenopdracht, oefening, linux, ssh, sshd-config, hardening, permitrootlogin, passwordauthentication]
labs: [Linux-server VM met werkende SSH-sleutelaanmelding, Tweede terminalvenster, Gebruiker met sudo-rechten]
wp: [B1-K2-W2]
status: general
source: OpenSSH | https://www.openssh.com/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je beperkt de SSH-server zodat root niet direct kan inloggen en wachtwoorden niet meer worden geaccepteerd. Doe dit pas als aanmelden met een sleutel aantoonbaar werkt, anders sluit je jezelf buiten.

## De opdracht

1. Houd een tweede SSH-sessie open tijdens alle stappen. Maak een kopie van de configuratie:

```bash change
sudo cp /etc/ssh/sshd_config /etc/ssh/sshd_config.oefen-backup
```

2. Open /etc/ssh/sshd_config met een editor en zet deze twee regels op de juiste waarde:

```text
PermitRootLogin no
PasswordAuthentication no
```

3. Controleer de syntaxis en de uiteindelijke waarden voordat je iets herstart:

```bash safe
sudo sshd -t
sudo sshd -T | grep -E "permitrootlogin|passwordauthentication"
```

4. Laad de configuratie opnieuw. De servicenaam is `ssh` op Debian en Ubuntu en `sshd` op RHEL en verwanten:

```bash change
sudo systemctl reload ssh
```

5. Open een derde sessie vanaf de client en test beide situaties:

```bash safe
ssh root@192.0.2.20
ssh -o PubkeyAuthentication=no student@192.0.2.20
```

## Beoordelingscriteria

- `sshd -t` geeft geen foutmelding vóór het herladen.
- `sshd -T` toont `permitrootlogin no` en `passwordauthentication no`; in de map /etc/ssh/sshd_config.d/ kan een bestand een eerdere waarde vasthouden, controleer daarom `sshd -T` en niet alleen je bestand.
- De oorspronkelijke sessie en een nieuwe sleutelaanmelding blijven werken.
- Root en de poging zonder sleutel worden geweigerd met Permission denied (publickey).

## Verwachte uitkomst

Een SSH-server die alleen sleutelaanmelding voor gewone gebruikers toestaat, plus een verslag met de uitvoer van `sshd -T` en de geweigerde pogingen.

## Controle achteraf

| Controle | Verwacht resultaat |
|---|---|
| `sudo sshd -t` | Geen uitvoer |
| Aanmelden als root | Permission denied |
| Aanmelden met sleutel als student | Lukt |

Ging er iets mis, zet dan de kopie terug met `sudo cp /etc/ssh/sshd_config.oefen-backup /etc/ssh/sshd_config` en laad de service opnieuw.
---
id: oefen-lnx-proces-beeindigen
title: Oefenopdracht: Een proces dat veel CPU gebruikt vinden en beëindigen
category: oefenopdrachten
subcategory: linux
description: De student spoort met top en ps een belastend proces op en stopt het met kill en het juiste signaal.
kind: template
platform: Linux
difficulty: beginner
tech: [top, ps, kill, signalen]
tags: [oefenopdracht, oefening, linux, processen, top, ps, kill, sigterm, cpu]
labs: [Linux VM met terminal, Twee terminalvensters]
wp: [B1-K3-W2]
status: general
source: Linux man-pages | https://man7.org/linux/man-pages/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je vindt een proces dat de processor zwaar belast en stopt het op een nette manier. Je leert ook het verschil tussen SIGTERM en SIGKILL.

## De opdracht

1. Start in terminal 1 een proces dat veel CPU gebruikt en noteer het PID dat de shell toont:

```bash change
yes > /dev/null &
```

2. Zoek het proces in terminal 2 met top (sorteren op CPU met Shift+P, afsluiten met q) en met ps:

```bash safe
top
ps aux --sort=-%cpu | head -5
```

3. Bekijk de details van het proces. Vervang `<PID>` door je nummer:

```bash safe
ps -p <PID> -o pid,ppid,user,%cpu,etime,cmd
```

4. Vraag het proces netjes te stoppen met SIGTERM (signaal 15, de standaard van kill):

```bash change
kill <PID>
```

5. Controleer of het weg is. Reageert het niet, gebruik dan als laatste redmiddel SIGKILL:

```bash change
kill -9 <PID>
```

> [!WAARSCHUWING] SIGKILL geeft het proces geen kans om bestanden af te sluiten of op te ruimen. Probeer altijd eerst `kill` zonder optie.

## Beoordelingscriteria

- Je identificeert het juiste proces op basis van het CPU-percentage en het commando, niet op naam alleen.
- Je gebruikt eerst SIGTERM en pas daarna, indien nodig, SIGKILL.
- Je beëindigt geen systeemprocessen of processen van andere gebruikers.
- Je legt uit waarom een proces SIGTERM kan opvangen maar SIGKILL niet.

## Verwachte uitkomst

Een systeem zonder het belastende proces en een verslag met de uitvoer van top of ps vóór en na het beëindigen.

## Controle achteraf

| Controle | Verwacht resultaat |
|---|---|
| `ps -p <PID>` | Geen regel meer onder de kop |
| `top` | Geen proces meer met bijna 100% CPU |
| `jobs` in terminal 1 | Melding Terminated voor de achtergrondtaak |
