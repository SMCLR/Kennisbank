---
id: virt-vhost-net-multiqueue
title: Netwerkprestaties van KVM-VM's verbeteren met vhost-net en multiqueue virtio-net
category: virtualisatie
subcategory: KVM en QEMU
description: Verklaart hoe vhost-net en meerdere wachtrijen de doorvoer van virtio-netwerkverkeer verhogen.
kind: concept
platform: KVM, QEMU, libvirt, Proxmox VE
difficulty: gevorderd
tech: [KVM, libvirt, virtio-net]
tags: [kvm, virtio, vhost-net, multiqueue, netwerkprestaties, ethtool]
wp: [B1-K2-W1, B1-K3-W1]
status: general
source: QEMU en libvirt documentatie | https://libvirt.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een virtio-netwerkkaart verwerkt verkeer standaard via een QEMU-proces in userspace en met één wachtrij. Bij hoge doorvoer wordt dat een knelpunt. Met vhost-net verplaatst de host de verwerking naar de kernel, en met multiqueue verdeel je het verkeer over meerdere vCPU's.

## Hoe het werkt

| Onderdeel | Werking | Effect |
| --- | --- | --- |
| virtio-net zonder vhost | Pakketten lopen door het QEMU-proces | Meer contextswitches, hogere CPU-belasting |
| vhost-net | Een kernelthread op de host verwerkt de virtqueues | Lagere latency en meer doorvoer |
| Multiqueue | Meerdere rx/tx-wachtrijparen per NIC | Verkeer verdeeld over meerdere vCPU's |

Het aantal wachtrijen zet je gelijk aan of lager dan het aantal vCPU's van de VM. Meer wachtrijen dan vCPU's levert niets op.

## Instellen in libvirt

Pas de interface in de domeindefinitie aan met `virsh edit <vm>`:

```xml
<interface type='bridge'>
  <source bridge='br0'/>
  <model type='virtio'/>
  <driver name='vhost' queues='4'/>
</interface>
```

In Proxmox VE geef je het aantal wachtrijen mee op de netwerkkaart:

```bash
qm set 101 --net0 virtio=<mac-adres>,bridge=vmbr0,queues=4
```

Start de VM daarna opnieuw op, want de hardware-definitie verandert pas bij een nieuwe start.

## Wachtrijen activeren in de gast

Linux-gasten gebruiken standaard nog maar één wachtrij. Schakel de extra wachtrijen in met ethtool:

```bash
ethtool -l eth0
ethtool -L eth0 combined 4
```

Dit blijft niet bewaard na een herstart. Leg het vast in een udev-regel, een systemd-unit of de netwerkconfiguratie van de gast.

## Als het niet werkt

- Zonder de kernelmodule is er geen vhost-offload. Controleer op de host met `lsmod | grep vhost_net` en laad hem zo nodig met `modprobe vhost_net`.
- Een VM met één vCPU heeft geen baat bij multiqueue.
- Meet voor en na met iperf3 met meerdere parallelle streams (`iperf3 -P 4`), omdat één TCP-stream toch op één wachtrij uitkomt.

## Controle achteraf

1. `ps -ef | grep vhost-` op de host toont per actieve VM een kernelthread `vhost-<pid>`.
2. `ethtool -l eth0` in de gast toont bij Current hardware settings het gewenste aantal combined-wachtrijen.
3. `grep virtio /proc/interrupts` in de gast laat interrupts zien verdeeld over meerdere CPU's.
4. Een iperf3-test met meerdere streams geeft een hogere totale doorvoer dan voor de wijziging.

---
id: virt-virsh-blockjobs
title: Live schijfbewerkingen met virsh blockcommit, blockpull en blockcopy
category: virtualisatie
subcategory: KVM en QEMU
description: Laat zien hoe je overlay-schijven samenvoegt of een schijf verplaatst terwijl de VM blijft draaien.
kind: procedure
platform: KVM, libvirt
difficulty: gevorderd
tech: [KVM, libvirt, virsh, qcow2]
tags: [virsh, blockcommit, blockpull, blockcopy, snapshot, qcow2]
wp: [B1-K2-W2, B1-K3-W2]
status: general
source: libvirt documentatie | https://libvirt.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Na een externe snapshot schrijft een draaiende VM naar een overlay-bestand. Met blockjobs voeg je die overlay weer samen met de basis, of verplaats je de schijf naar andere opslag, zonder de VM uit te zetten.

## Overzicht van de drie commando's

| Commando | Richting | Gebruik |
| --- | --- | --- |
| `blockcommit` | Overlay wordt teruggeschreven in de basis | Snapshot opruimen |
| `blockpull` | Gegevens uit de basis worden in de overlay getrokken | Keten loskoppelen van de basis |
| `blockcopy` | Hele schijf wordt naar een nieuw bestand gekopieerd | Schijf naar andere opslag verplaatsen |

## Snapshot samenvoegen met blockcommit

Maak eerst een externe snapshot en bekijk de schijfketen:

```bash
virsh snapshot-create-as web01 snap1 --disk-only --atomic
virsh domblklist web01
```

De actieve laag samenvoegen met de basis en terugschakelen doe je met pivot:

```bash
virsh blockcommit web01 vda --active --verbose --pivot
```

Zonder `--pivot` blijft de VM op de overlay schrijven en moet je de job zelf afronden met `virsh blockjob web01 vda --pivot`.

## Keten loskoppelen met blockpull

```bash
virsh blockpull web01 vda --wait --verbose
```

De overlay bevat daarna alle gegevens en heeft geen backing file meer nodig.

## Schijf verplaatsen met blockcopy

```bash
virsh blockcopy web01 vda /nieuwe-opslag/web01.qcow2 --format qcow2 --wait --verbose --pivot
```

Met `--pivot` schakelt de VM aan het eind over op de kopie. Zonder deze optie blijft de VM op de oude schijf en moet je de job afbreken of afronden.

## Voortgang en problemen

```bash
virsh blockjob web01 vda --info
```

Een job die op 100 procent staat maar niet afrondt, wacht op een pivot of abort. Controleer bij een lopende job eerst met `--info` voordat je een nieuwe start, want per schijf draait maar één blockjob tegelijk. Maak voor een bewerking op productiegegevens eerst een back-up.

## Controle achteraf

1. `virsh domblklist web01` toont het verwachte bronpad.
2. `qemu-img info --backing-chain /pad/naar/schijf.qcow2` toont een korte of geen keten meer. Gebruik `-U` als de VM de schijf nog open heeft.
3. `virsh blockjob web01 vda --info` meldt dat er geen actieve job is.
4. De VM reageert normaal en een controle van het bestandssysteem in de gast geeft geen fouten.

---
id: virt-proxmox-opstartvolgorde
title: Opstartvolgorde en vertraging van VM's en containers in Proxmox VE
category: virtualisatie
subcategory: Proxmox VE
description: Beschrijft de instellingen onboot, order, up en down zodat afhankelijke systemen in de juiste volgorde starten.
kind: procedure
platform: Proxmox VE
difficulty: beginner
tech: [Proxmox VE, qm, pct]
tags: [proxmox, onboot, startup, order, volgorde, containers]
wp: [B1-K2-W1, B1-K3-W1]
status: general
source: Proxmox VE documentatie | https://pve.proxmox.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Na een herstart van een Proxmox-node moeten afhankelijke systemen in de juiste volgorde komen: eerst de domeincontroller en de database, daarna de applicatieserver. Dat regel je per gast met de instelling startup.

## De instellingen

| Instelling | Betekenis |
| --- | --- |
| `onboot` | Start de gast automatisch bij het opstarten van de node |
| `order` | Volgnummer. Lage getallen starten eerst, bij afsluiten juist als laatste |
| `up` | Aantal seconden wachttijd voordat de volgende gast start |
| `down` | Aantal seconden dat het afsluiten van deze gast maximaal mag duren |

Gasten zonder `order` krijgen de waarde any en starten na de gasten met een volgnummer.

## Instellen op de opdrachtregel

```bash
qm set 101 --onboot 1 --startup order=1,up=60,down=120
qm set 102 --onboot 1 --startup order=2,up=30
pct set 201 --onboot 1 --startup order=3
```

VM 101 start eerst. Pas na 60 seconden volgt VM 102, daarna de container. Bij afsluiten van de node gaat het in omgekeerde volgorde.

In de webinterface vind je dit bij de gast onder Options, de regels Start at boot en Start/Shutdown order.

## Een goede wachttijd kiezen

- Kies `up` op basis van de echte opstarttijd van de dienst, niet op gevoel. Meet hoe lang een domeincontroller of database nodig heeft.
- Geef een zware VM een ruime `down`-waarde, zodat hij netjes afsluit voordat Proxmox hem afbreekt.
- Verspreid niet alles over tientallen volgnummers. Groepeer per laag, bijvoorbeeld 1 voor infrastructuur, 2 voor databases en 3 voor applicaties.

## Let op bij HA

Gasten die onder Proxmox HA vallen, worden door de HA-stack beheerd. De startup-volgorde is daar niet de plek om afhankelijkheden te regelen. Gebruik voor HA de statusinstelling van de resource en eventueel groepen of regels.

## Controle achteraf

1. `qm config 101 | grep -E "onboot|startup"` toont de ingestelde waarden.
2. `pct config 201 | grep -E "onboot|startup"` doet hetzelfde voor containers.
3. Herstart de node in een onderhoudsvenster en kijk met `journalctl -b -u pve-guests` of de gasten in de bedoelde volgorde starten.
4. Controleer na de start dat de afhankelijke dienst echt bereikbaar is, niet alleen dat de VM draait.

---
id: virt-proxmox-corosync-netwerk
title: Corosync-netwerk in Proxmox VE: aparte links, redundantie en latency-eisen
category: virtualisatie
subcategory: Proxmox VE
description: Verklaart waarom clustercommunicatie een eigen, redundant netwerk met lage latency nodig heeft en hoe je links toevoegt.
kind: concept
platform: Proxmox VE
difficulty: gevorderd
tech: [Proxmox VE, Corosync, knet]
tags: [proxmox, corosync, cluster, latency, quorum, pvecm]
wp: [B1-K2-W2, B1-K3-W1]
status: general
source: Proxmox VE documentatie | https://pve.proxmox.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Corosync houdt de nodes van een cluster in contact en bepaalt het quorum. Is dit verkeer traag of valt het weg, dan verliest een node het quorum en kunnen HA-gasten onverwacht herstarten. Daarom geef je Corosync een eigen netwerk.

## Eisen aan het netwerk

| Eis | Richtlijn |
| --- | --- |
| Latency | Laag en stabiel. Proxmox adviseert onder de 5 ms |
| Bandbreedte | Weinig nodig, maar het verkeer mag nooit vertraagd worden |
| Scheiding | Niet delen met opslag, back-up of migratieverkeer |
| Redundantie | Minstens twee onafhankelijke links |

Een volgelopen opslagnetwerk dat Corosync-pakketten vertraagt, is een klassieke oorzaak van clusterproblemen.

## Links toevoegen bij het aanmaken

```bash
pvecm create productie --link0 10.10.10.11 --link1 10.20.20.11
pvecm add 10.10.10.11 --link0 10.10.10.12 --link1 10.20.20.12
```

Proxmox ondersteunt meerdere links en kiest op basis van prioriteit welke actief is. Gebruik voor link1 een andere switch en andere netwerkkaart dan voor link0.

## Link toevoegen aan een bestaand cluster

Pas `/etc/pve/corosync.conf` aan. Werk niet rechtstreeks in het live bestand, maar maak een kopie:

```bash
cp /etc/pve/corosync.conf /etc/pve/corosync.conf.new
nano /etc/pve/corosync.conf.new
```

Voeg bij elke node een `ring1_addr` toe en een tweede `interface`-blok in het gedeelte totem. Verhoog `config_version` met 1. Controleer de syntaxis en vervang daarna het origineel:

```bash
cp /etc/pve/corosync.conf /etc/pve/corosync.conf.bak
mv /etc/pve/corosync.conf.new /etc/pve/corosync.conf
```

Corosync leest de nieuwe configuratie automatisch in en verspreidt hem naar alle nodes.

## Latency meten

```bash
ping -c 100 -i 0.2 10.10.10.12
```

Kijk naar maximale waarden en pakketverlies, niet alleen naar het gemiddelde.

## Controle achteraf

1. `corosync-cfgtool -s` toont voor elke link de status connected naar alle nodes.
2. `pvecm status` meldt Quorate: Yes en het juiste aantal nodes.
3. Trek tijdelijk de kabel van link0 uit op één node. Het cluster blijft quorate en link1 neemt het over.
4. Herstel de kabel en controleer dat beide links weer verbonden zijn.

---
id: virt-proxmox-bonding
title: Netwerkbonding op een Proxmox VE-host: active-backup en LACP
category: virtualisatie
subcategory: Proxmox VE
description: Laat zien hoe je meerdere NIC's bundelt onder een bridge en welke bondmodus bij welke switch past.
kind: procedure
platform: Proxmox VE
difficulty: gemiddeld
tech: [Proxmox VE, Linux bonding, ifupdown2]
tags: [proxmox, bond, active-backup, lacp, 802.3ad, bridge]
wp: [B1-K2-W1, B1-K2-W2]
status: general
source: Proxmox VE documentatie | https://pve.proxmox.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met een bond bundel je twee netwerkkaarten tot één logische interface. Je krijgt redundantie bij uitval van een kabel of poort, en in sommige modi ook meer doorvoer. Onder een bridge zorgt de bond voor een betrouwbare uplink voor alle VM's.

## Kies de modus

| Modus | Switchinstelling nodig | Gebruik |
| --- | --- | --- |
| `active-backup` | Geen | Eenvoudig, werkt ook met twee losse switches |
| `802.3ad` (LACP) | LACP-poortgroep op de switch | Meer doorvoer en redundantie |
| `balance-alb` | Geen | Lastverdeling zonder switchconfiguratie, minder voorspelbaar |

Heb je geen beheer over de switch, kies dan active-backup.

## Configuratie in /etc/network/interfaces

Active-backup:

```text
auto bond0
iface bond0 inet manual
    bond-slaves eno1 eno2
    bond-miimon 100
    bond-mode active-backup
    bond-primary eno1

auto vmbr0
iface vmbr0 inet static
    address 192.0.2.10/24
    gateway 192.0.2.1
    bridge-ports bond0
    bridge-stp off
    bridge-fd 0
```

Voor LACP wijzig je de bondregels:

```text
    bond-mode 802.3ad
    bond-xmit-hash-policy layer2+3
```

Maak op de switch eerst een LACP-poortgroep met de twee poorten, anders valt het verkeer weg.

## Toepassen

```bash
ifreload -a
```

Doe dit bij voorkeur via de console of IPMI. Een fout in de configuratie van de uplink kan je netwerkverbinding naar de host verbreken.

## Let op

- Een enkele verbinding krijgt bij LACP nooit meer bandbreedte dan één poort. De winst zit in meerdere gelijktijdige stromen.
- Gebruik bij active-backup een andere switch voor elke poort om ook een switchstoring op te vangen.
- Zet `bond-miimon 100` altijd aan, anders merkt de bond een uitgevallen link niet.

## Controle achteraf

1. `cat /proc/net/bonding/bond0` toont de modus en per slave MII Status: up.
2. Bij LACP staat er een Partner Mac Address en een gelijke Aggregator ID voor beide slaves.
3. Trek één kabel eruit. De host blijft bereikbaar via `ping`.
4. `ip -br link show bond0` toont de bond als UP.

---
id: virt-pbs-sync-jobs
title: Proxmox Backup Server: back-ups offsite kopiëren met remotes en sync jobs
category: virtualisatie
subcategory: Proxmox VE
description: Beschrijft hoe je een tweede PBS koppelt en back-ups automatisch naar een andere locatie synchroniseert.
kind: procedure
platform: Proxmox Backup Server
difficulty: gemiddeld
tech: [Proxmox Backup Server, proxmox-backup-manager]
tags: [pbs, sync job, remote, offsite, back-up, datastore]
wp: [B1-K2-W2, B1-K3-W2]
status: general
source: Proxmox Backup Server documentatie | https://pbs.proxmox.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een back-up op dezelfde locatie als de productie beschermt niet tegen brand of diefstal. Met een tweede Proxmox Backup Server op een andere locatie bewaar je een kopie. De tweede server haalt de snapshots op uit de eerste: dat heet een sync job.

## Hoe het werkt

| Onderdeel | Betekenis |
| --- | --- |
| Remote | Verbinding naar de bron-PBS, met gebruiker en vingerafdruk |
| Sync job | Geplande taak die snapshots van een remote datastore kopieert |
| Pull | De offsite server haalt de gegevens op en schrijft ze lokaal |

De overdracht is incrementeel. Alleen chunks die nog niet bestaan, gaan over de lijn.

## Voorbereiding op de bronserver

Maak een aparte gebruiker met alleen leesrechten, bijvoorbeeld `sync@pbs`, en geef die op de bron-datastore een rol waarmee hij back-ups mag lezen (zoals DatastoreReader). Gebruik hiervoor liever een API-token dan een wachtwoord. Lees de vingerafdruk van de bron af:

```bash
proxmox-backup-manager cert info
```

## Remote en sync job aanmaken op de offsite server

```bash
proxmox-backup-manager remote create hoofdkantoor --host pbs1.example.nl --auth-id sync@pbs --password <wachtwoord> --fingerprint <vingerafdruk>

proxmox-backup-manager sync-job create sync-nachtelijk --store offsite --remote hoofdkantoor --remote-store hoofd --schedule "daily"
```

`--remote-store` is de datastore op de bron, `--store` de lokale doeldatastore. Met `--remove-vanished true` verdwijnen snapshots die op de bron zijn opgeruimd ook lokaal. Zet dit bewust aan of uit, want het bepaalt of een per ongeluk gewiste bron ook je kopie meeneemt.

## Beheer en rechten

- Op de offsite server heeft de gebruiker die de job uitvoert schrijfrechten op de lokale datastore nodig.
- Laat prune en garbage collection op de offsite datastore met een eigen retentie draaien.
- Open alleen poort 8007 tussen de twee locaties.

## Controle achteraf

1. `proxmox-backup-manager remote list` toont de remote.
2. `proxmox-backup-manager sync-job list` toont de job met het schema.
3. Start de job met `proxmox-backup-manager sync-job run sync-nachtelijk` en lees het resultaat in de taaklog van de webinterface.
4. Controleer onder de lokale datastore dat de snapshots van de bron zichtbaar zijn en test een restore van één snapshot.

---
id: virt-pbs-encryptie
title: Proxmox Backup Server: client-side encryptie en sleutelbeheer
category: virtualisatie
subcategory: Proxmox VE
description: Legt uit hoe back-ups vóór verzending worden versleuteld en hoe je de sleutel veilig bewaart.
kind: concept
platform: Proxmox Backup Server, Proxmox VE
difficulty: gevorderd
tech: [Proxmox Backup Server, proxmox-backup-client, AES]
tags: [pbs, encryptie, sleutel, back-up, privacy, proxmox-backup-client]
wp: [B1-K2-W2, B1-K3-W1]
status: general
source: Proxmox Backup Server documentatie | https://pbs.proxmox.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij client-side encryptie versleutelt de back-upclient de gegevens voordat ze naar de server gaan. De PBS-server, een hostingpartij of een dief van de schijven ziet alleen versleutelde chunks. Het nadeel: raak je de sleutel kwijt, dan zijn de back-ups onherstelbaar.

## Wat wel en niet werkt

| Aspect | Gevolg |
| --- | --- |
| Vertrouwen in de server | Niet nodig voor de vertrouwelijkheid |
| Deduplicatie | Werkt binnen back-ups met dezelfde sleutel |
| Verify jobs | Controleren de integriteit, maar niet de inhoud |
| Verloren sleutel | Back-ups zijn permanent onleesbaar |

## Sleutel aanmaken op een Linux-client

```bash
proxmox-backup-client key create
```

De sleutel komt standaard in de configuratiemap van de gebruiker. Je kiest een wachtwoord of maakt een sleutel zonder wachtwoord voor geautomatiseerde taken. Een sleutel zonder wachtwoord moet je extra goed afschermen met bestandsrechten.

Back-up met de sleutel:

```bash
proxmox-backup-client backup root.pxar:/ --repository backup@pbs@pbs1.example.nl:store1
```

Met een eigen sleutelbestand gebruik je `--keyfile <pad>`. Wil je een back-up zonder versleuteling uitvoeren terwijl er een standaardsleutel bestaat, dan geef je `--crypt-mode none` mee.

## Proxmox VE-opslag

Bij een PBS-storage in Proxmox VE zet je de sleutel op de storage:

```bash
pvesm set pbs-offsite --encryption-key autogen
```

Proxmox VE maakt de sleutel aan en bewaart hem op de node in de clusterconfiguratie. Download de sleutel direct na het aanmaken uit de webinterface van de storage en bewaar hem buiten het cluster.

## Sleutel veilig bewaren

- Maak een papieren kopie met `proxmox-backup-client key paperkey` en bewaar die in een kluis.
- Leg een kopie in een wachtwoordbeheerder op een tweede locatie.
- Een master key (`proxmox-backup-client key create-master-key`) geeft je een noodroute: de gebruikerssleutel wordt dan ook met een publieke sleutel versleuteld opgeslagen, zodat een beheerder met de privésleutel kan herstellen.

## Controle achteraf

1. De back-up toont in de webinterface bij de snapshot de encryptiestatus Encrypted.
2. Herstel een testbestand met de sleutel naar een tijdelijke map.
3. Probeer het herstel zonder sleutel. Dit moet mislukken.
4. Controleer dat de sleutelkopie op een tweede locatie echt leesbaar is.

---
id: virt-proxmox-iscsi-lvm
title: Gedeelde iSCSI-opslag met LVM in een Proxmox VE-cluster
category: virtualisatie
subcategory: Proxmox VE
description: Laat zien hoe je een iSCSI-LUN als gedeelde LVM-storage aan alle clusternodes koppelt en welke beperkingen er zijn.
kind: procedure
platform: Proxmox VE
difficulty: gevorderd
tech: [Proxmox VE, iSCSI, LVM, multipath]
tags: [proxmox, iscsi, lvm, shared storage, san, pvesm]
wp: [B1-K2-W1, B1-K2-W2]
status: general
source: Proxmox VE documentatie | https://pve.proxmox.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met een iSCSI-LUN die alle clusternodes zien, kun je gedeelde blokopslag gebruiken voor live migratie en HA. Proxmox gebruikt hiervoor LVM bovenop de LUN: één node maakt de volumegroep aan, alle nodes gebruiken hem.

## Beperkingen vooraf

| Onderwerp | Gevolg |
| --- | --- |
| Thick LVM | Geen thin provisioning op gedeelde LVM |
| Snapshots | Niet beschikbaar op klassieke gedeelde LVM |
| Cluster | Alle nodes moeten de LUN benaderen via dezelfde bron |
| Pad | Gebruik bij meerdere paden multipath |

## Stappen

1. Voeg de iSCSI-opslag toe op clusterniveau, met content op none zodat gasten de LUN niet rechtstreeks gebruiken:

```bash
pvesm add iscsi san1 --portal 192.0.2.50 --target iqn.2026-01.nl.example:storage.lun1 --content none
```

2. Zoek het apparaat op één node:

```bash
ls -l /dev/disk/by-id/ | grep scsi
```

3. Maak de volumegroep op die ene node. Dit overschrijft alle bestaande gegevens op de LUN:

```bash
pvcreate /dev/disk/by-id/<scsi-id-van-de-lun>
vgcreate vg_san /dev/disk/by-id/<scsi-id-van-de-lun>
```

4. Voeg de LVM-storage toe als gedeeld:

```bash
pvesm add lvm san-lvm --vgname vg_san --shared 1 --content images,rootdir
```

De optie `--shared 1` vertelt Proxmox dat alle nodes hetzelfde volume zien. Zonder deze optie werkt live migratie niet goed.

## Praktische tips

- Gebruik een apart storage-VLAN en een aparte netwerkkaart, los van Corosync.
- Bij meerdere paden naar de SAN installeer je `multipath-tools` en gebruik je het multipath-apparaat in `pvcreate`.
- Beperk de LUN op de SAN tot de initiator-IQN's van de clusternodes.

## Controle achteraf

1. `iscsiadm -m session` toont op elke node een actieve sessie.
2. `pvesm status` toont de storage san-lvm als active op alle nodes.
3. `vgs` toont op elke node de volumegroep vg_san.
4. Maak een testdisk en voer een live migratie uit tussen twee nodes. Dit moet slagen.

---
id: virt-proxmox-node-ip-hostnaam
title: IP-adres of hostnaam van een Proxmox VE-node wijzigen
category: virtualisatie
subcategory: Proxmox VE
description: Geeft de bestanden en stappen om een node te hernoemen of te hernummeren, los en in een cluster.
kind: procedure
platform: Proxmox VE
difficulty: gevorderd
tech: [Proxmox VE, pvecm, Corosync]
tags: [proxmox, hostnaam, ip-adres, cluster, corosync, hosts]
wp: [B1-K2-W2, B1-K3-W2]
status: general
source: Proxmox VE documentatie | https://pve.proxmox.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Proxmox verwacht dat de hostnaam van een node naar zijn IP-adres vertaalt. Na een verhuizing of hernoeming moeten daarom meerdere bestanden kloppen. Het risico verschilt sterk tussen een losse node en een node in een cluster.

## Bestanden die een rol spelen

| Bestand | Inhoud |
| --- | --- |
| `/etc/hostname` | Naam van de node |
| `/etc/hosts` | Koppeling van naam en IP-adres |
| `/etc/network/interfaces` | Netwerkconfiguratie |
| `/etc/pve/corosync.conf` | Adressen van de clusternodes |
| `/etc/pve/nodes/<naam>/` | Configuratie van de gasten op de node |

## Losse node: IP-adres wijzigen

Pas het adres aan in `/etc/network/interfaces` en in `/etc/hosts`, en laad het netwerk:

```bash
ifreload -a
hostname --ip-address
```

De laatste regel moet het nieuwe adres tonen, anders starten de Proxmox-diensten met fouten. Doe dit via de console, niet via SSH.

## Losse node: hostnaam wijzigen

Zet de nieuwe naam in `/etc/hostname` en `/etc/hosts` en herstart. Verplaats daarna de gastconfiguraties, want die staan nog onder de oude nodenaam:

```bash
mv /etc/pve/nodes/oud/qemu-server/*.conf /etc/pve/nodes/nieuw/qemu-server/
mv /etc/pve/nodes/oud/lxc/*.conf /etc/pve/nodes/nieuw/lxc/
```

Controleer ook `/etc/pve/storage.cfg` op opslag die aan de oude naam gekoppeld is.

## Node in een cluster

- De hostnaam van een clusterlid wijzig je niet. Verwijder de node uit het cluster en voeg hem opnieuw toe onder de nieuwe naam.
- Een IP-adres wijzig je alleen met een gepland onderhoudsvenster. Zet eerst het nieuwe adres in `/etc/hosts` op alle nodes, werk daarna `ring0_addr` in `/etc/pve/corosync.conf` bij (via een kopie en met een hogere `config_version`) en herstart Corosync op elke node.

Maak voor je begint een back-up van `/etc/pve` en van de gasten. Een fout kan het quorum kosten.

## Certificaten bijwerken

```bash
pvecm updatecerts --force
systemctl restart pveproxy
```

## Controle achteraf

1. `hostname`, `hostname --ip-address` en `getent hosts $(hostname)` geven naam en juist adres.
2. `pvecm status` toont alle nodes en Quorate: Yes.
3. `qm list` en `pct list` tonen de gasten op de node.
4. De webinterface is bereikbaar op het nieuwe adres zonder certificaatfout.

---
id: virt-proxmox-ceph-osd-vervangen
title: Een defecte Ceph-OSD vervangen in Proxmox VE
category: virtualisatie
subcategory: Proxmox VE
description: Beschrijft hoe je een kapotte OSD uitschakelt, verwijdert en vervangt terwijl Ceph herstelt.
kind: procedure
platform: Proxmox VE, Ceph
difficulty: gevorderd
tech: [Proxmox VE, Ceph, pveceph]
tags: [ceph, osd, pveceph, schijf vervangen, herstel, proxmox]
wp: [B1-K2-W2, B1-K3-W2]
status: general
source: Proxmox VE documentatie | https://pve.proxmox.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een OSD is de Ceph-dienst voor één schijf. Valt die schijf uit, dan herstelt Ceph de ontbrekende kopieën op andere OSD's. Jij vervangt de schijf en maakt een nieuwe OSD aan, zonder het cluster te onderbreken.

## Eerst vaststellen

```bash
ceph -s
ceph osd tree
ceph health detail
```

Zoek de OSD met status down en noteer het nummer en de node. Controleer dat de rest van het cluster gezond genoeg is om een schijf te missen. Staan er al andere OSD's of nodes uit, stop dan en los dat eerst op.

## Stappen

| Stap | Doel |
| --- | --- |
| OSD op out zetten | Ceph verplaatst de gegevens naar andere OSD's |
| Wachten op herstel | De status moet weer HEALTH_OK worden |
| OSD stoppen en verwijderen | Schijf vrijgeven |
| Nieuwe schijf plaatsen | Hardwarevervanging |
| Nieuwe OSD aanmaken | Terug in het cluster |

```bash
ceph osd out 7
ceph -w
```

Is de schijf nog half leesbaar, wacht dan tot het herstel klaar is. Is hij volledig dood, dan hoef je niet te wachten, maar dan telt je redundantie tijdelijk lager.

Controleer of het veilig is voordat je verwijdert:

```bash
ceph osd safe-to-destroy 7
```

## Verwijderen en vervangen

Waarschuwing: de optie `--cleanup` wist de partitietabel van de schijf. Controleer eerst het juiste apparaat.

```bash
systemctl stop ceph-osd@7
pveceph osd destroy 7 --cleanup
```

Plaats de nieuwe schijf en maak een OSD aan op de node:

```bash
pveceph osd create /dev/sdd
```

Heb je een aparte DB- of WAL-schijf, geef dan het apparaat mee met `--db_dev`. Ceph vult de nieuwe OSD automatisch met gegevens.

## Let op

- Vervang nooit twee schijven tegelijk in verschillende failure domains.
- Beperk eventueel de herstelsnelheid tijdens kantooruren als gasten trager worden.

## Controle achteraf

1. `ceph osd tree` toont de nieuwe OSD als up en in.
2. `ceph -s` meldt na afloop HEALTH_OK en alle PG's active+clean.
3. `pveceph osd` of de webinterface onder Ceph toont de nieuwe OSD op de juiste node.
4. Controleer met `smartctl -a /dev/sdd` de gezondheid van de nieuwe schijf.
