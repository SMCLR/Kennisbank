---
id: virtualisatie-open-vswitch-kvm-proxmox
title: Open vSwitch op KVM en Proxmox: basisconfiguratie en verschil met een Linux-bridge
category: virtualisatie
subcategory: virtuele netwerken
description: Introduceert Open vSwitch en wanneer het meerwaarde heeft boven een gewone Linux-bridge.
kind: concept
platform: Linux (KVM/libvirt), Proxmox VE
difficulty: gevorderd
tech: [Open vSwitch, KVM, libvirt, Proxmox VE]
tags: [open vswitch, ovs, ovs-vsctl, linux bridge, vlan trunk, virtuele switch, libvirt, proxmox]
wp: [B1-K2-W1, B1-K2-W2]
status: general
source: Open vSwitch documentatie | https://www.openvswitch.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Open vSwitch (OVS) is een virtuele switch voor Linux met meer functies dan de ingebouwde Linux-bridge. Je leert wanneer OVS de moeite waard is en hoe je een eenvoudige OVS-bridge opzet.

## Verschil met een Linux-bridge

| Onderwerp | Linux-bridge | Open vSwitch |
| --- | --- | --- |
| Installatie | Zit in de kernel | Extra pakket `openvswitch-switch` |
| VLAN-afhandeling | Per VLAN een subinterface of VLAN-filtering | Tag per poort, trunks met `trunks=` |
| Bewaking | Beperkt | Port mirroring, NetFlow, sFlow |
| Beheer | `ip` en `bridge` | `ovs-vsctl` en `ovs-appctl` |
| Complexiteit | Laag | Hoger, eigen database (ovsdb) |

Voor een enkele host met een paar VLAN's volstaat een Linux-bridge. Kies OVS als je mirroring, sFlow of een centrale SDN-controller nodig hebt.

## Basisconfiguratie

Installeer het pakket en maak een bridge met een uplink. Let op: als je de uplink via SSH gebruikt, verlies je tijdelijk de verbinding. Werk bij voorkeur via de console.

```bash change admin
apt install openvswitch-switch
ovs-vsctl add-br ovsbr0
ovs-vsctl add-port ovsbr0 eno2
ovs-vsctl set port eno2 trunks=10,20
```

Een VM-poort in VLAN 10 zet je op access-modus.

```bash change admin
ovs-vsctl set port vnet0 tag=10
```

## KVM en Proxmox

In libvirt koppel je een VM aan de OVS-bridge met een `virtualport` van het type `openvswitch`.

```xml
<interface type='bridge'>
  <source bridge='ovsbr0'/>
  <virtualport type='openvswitch'/>
  <model type='virtio'/>
</interface>
```

Proxmox VE gebruikt standaard een Linux-bridge (`vmbr0`). OVS-bridges maak je in de webinterface onder het netwerk van de node, nadat `openvswitch-switch` is geinstalleerd.

## Inspectie

```bash safe
ovs-vsctl show
ovs-vsctl list-ports ovsbr0
ovs-appctl fdb/show ovsbr0
```

## Controle achteraf

- `ovs-vsctl show` toont de bridge, de uplink en de VM-poorten zonder fouten.
- `ovs-appctl fdb/show ovsbr0` laat MAC-adressen van de VM's in het juiste VLAN zien.
- Een VM in VLAN 10 bereikt de gateway en een VM in een ander VLAN niet.
- Na een herstart van de host staat de bridge er nog (de configuratie staat in ovsdb).

---
id: virtualisatie-libvirt-netwerkmodi-nat-routed-isolated-bridge
title: libvirt-netwerkmodi: NAT (virbr0), routed, isolated, bridge en macvtap
category: virtualisatie
subcategory: kvm-libvirt
description: Vergelijkt de netwerkopties van libvirt en hoe je ze definieert met virsh net-commando's.
kind: reference
platform: Linux (KVM/libvirt)
difficulty: gemiddeld
tech: [libvirt, KVM, virsh]
tags: [libvirt, virbr0, nat, routed, isolated, bridge, macvtap, virsh net-define, default network]
wp: [B1-K2-W1, B1-K2-W2]
status: general
source: libvirt documentatie, Network XML | https://libvirt.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

libvirt kent meerdere manieren om een VM aan het netwerk te koppelen. Je kiest de modus die past bij de vraag: moet de VM internet bereiken, moet hij van buiten bereikbaar zijn, of juist niet?

## De modi

| Modus | Hoe het werkt | VM bereikbaar van buiten | Gebruik |
| --- | --- | --- | --- |
| NAT | Standaardnetwerk `default` met bridge `virbr0`, vertaalt naar het IP-adres van de host | Nee | Test en desktop |
| Routed | Host routeert zonder NAT, het LAN heeft een route naar het VM-subnet nodig | Ja, met route | Servers met eigen subnet |
| Isolated | Alleen VM's onderling en de host | Nee | Afgeschermd lab |
| Bridge | VM krijgt een IP-adres uit het LAN via een host-bridge | Ja | Productie |
| macvtap (`type='direct'`) | VM hangt direct op een fysieke NIC | Ja, maar niet vanaf de host zelf | Eenvoudig, geen bridge |

## Een netwerk definieren

Voorbeeld van een isolated netwerk: er staat geen `<forward>`-element in.

```xml
<network>
  <name>lab-isolated</name>
  <bridge name='virbr10' stp='on' delay='0'/>
  <ip address='192.168.150.1' netmask='255.255.255.0'>
    <dhcp>
      <range start='192.168.150.100' end='192.168.150.200'/>
    </dhcp>
  </ip>
</network>
```

Voor NAT voeg je `<forward mode='nat'/>` toe, voor routed `<forward mode='route' dev='eno1'/>`. Een bridge-netwerk gebruikt `<forward mode='bridge'/>` met `<bridge name='br0'/>`.

```bash change admin
virsh net-define lab-isolated.xml
virsh net-start lab-isolated
virsh net-autostart lab-isolated
```

## Beheer en inspectie

```bash safe
virsh net-list --all
virsh net-dumpxml default
virsh net-dhcp-leases default
```

Een netwerk verwijderen doe je met `virsh net-destroy` (stoppen) en `virsh net-undefine` (definitie wissen). Verbind je actieve VM's met het netwerk, stop die dan eerst.

## macvtap

In het domein-XML van de VM gebruik je:

```xml
<interface type='direct'>
  <source dev='eno1' mode='bridge'/>
  <model type='virtio'/>
</interface>
```

De host kan een VM op dezelfde macvtap niet bereiken. Wil je dat wel, gebruik dan een echte bridge.

## Controle achteraf

- `virsh net-list --all` toont het netwerk als `active` met autostart `yes`.
- In de VM krijg je een IP-adres uit het verwachte bereik (`ip addr`).
- NAT-VM's bereiken internet, isolated VM's niet.
- Bij routed werkt een ping vanaf een LAN-client alleen als de route naar het VM-subnet bestaat.

---
id: virtualisatie-vds-private-vlans
title: Private VLAN's op een vSphere Distributed Switch
category: virtualisatie
subcategory: vmware vsphere
description: Beschrijft promiscuous, isolated en community PVLAN's binnen vSphere en hoe je ze toewijst aan poortgroepen.
kind: procedure
platform: VMware vSphere
difficulty: gevorderd
tech: [vSphere, vDS, PVLAN]
tags: [pvlan, private vlan, promiscuous, isolated, community, distributed switch, poortgroep, vlan]
wp: [B1-K2-W1, B1-K3-W1]
status: general
source: VMware vSphere documentatie | https://docs.vmware.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met Private VLAN's (PVLAN) splits je één VLAN op in secundaire VLAN's om verkeer tussen VM's te beperken, zonder per groep een eigen subnet te maken. Dit werkt alleen op een vSphere Distributed Switch, niet op een standard switch.

## De drie soorten

| Type | Mag praten met |
| --- | --- |
| Promiscuous | Alle poorten in het primaire VLAN, bijvoorbeeld een gateway |
| Isolated | Alleen promiscuous-poorten, niet met andere isolated VM's |
| Community | Poorten in dezelfde community en promiscuous-poorten |

De promiscuous secundaire VLAN heeft hetzelfde ID als de primaire VLAN. Alle VM's delen één IP-subnet.

## Stappenplan

1. Kies in de vSphere Client de Distributed Switch, ga naar Configure, Settings, Private VLAN en kies Edit.
2. Voeg een primair VLAN-ID toe, bijvoorbeeld 100.
3. Voeg secundaire VLAN's toe: 101 als isolated en 102 als community.
4. Maak per rol een poortgroep. Kies bij de VLAN-instellingen het type Private VLAN en selecteer het secundaire VLAN.
5. Plaats de gateway of firewall in de promiscuous poortgroep en de overige VM's in isolated of community.
6. Controleer of de fysieke switch PVLAN ondersteunt en dezelfde VLAN's kent. Anders gaat verkeer tussen hosts niet goed.

## Voorbeeld

Een DMZ-segment met drie webservers. Zet ze in VLAN 101 (isolated): ze bereiken de firewall in de promiscuous poortgroep, maar kunnen elkaar niet aanvallen na een compromittering.

```powershell safe
Get-VDPortgroup | Select-Object Name, VlanConfiguration
```

## Valkuilen

- Een isolated VM is niet bereikbaar voor een andere isolated VM, ook niet op dezelfde host.
- Zonder PVLAN-ondersteuning op de fysieke switch komt verkeer tussen hosts niet door.
- Documenteer de VLAN-ID's; de primaire en secundaire ID's mogen niet overlappen met bestaande VLAN's.

## Controle achteraf

- De poortgroepen tonen in de VLAN-kolom het juiste Private VLAN-type.
- Twee isolated VM's kunnen elkaar niet pingen, beide pingen de gateway wel.
- Twee VM's in dezelfde community pingen elkaar wel.
- Dit gedrag is gelijk op VM's die op verschillende hosts draaien.

---
id: virtualisatie-vds-network-io-control
title: Network I/O Control op een vSphere Distributed Switch
category: virtualisatie
subcategory: vmware vsphere
description: Legt uit hoe je bandbreedte verdeelt tussen vMotion, storage, beheer en VM-verkeer met shares, reservations en limits.
kind: concept
platform: VMware vSphere
difficulty: gevorderd
tech: [vSphere, vDS, Network I/O Control]
tags: [nioc, network io control, shares, reservation, limit, vmotion, bandbreedte, distributed switch]
wp: [B1-K2-W1, B1-K3-W1]
status: general
source: VMware vSphere documentatie | https://docs.vmware.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Network I/O Control (NIOC) verdeelt de bandbreedte van de uplinks tussen verschillende verkeerstypen, zodat een vMotion of backup het VM-verkeer niet verdringt. NIOC werkt op een Distributed Switch.

## Begrippen

| Instelling | Betekenis |
| --- | --- |
| Shares | Relatief gewicht bij drukte, bijvoorbeeld Laag, Normaal, Hoog of een eigen waarde |
| Reservation | Gegarandeerde bandbreedte in Mbit/s per fysieke NIC |
| Limit | Maximale bandbreedte in Mbit/s |

Shares werken alleen als een uplink vol raakt. Zonder drukte mag elk verkeerstype meer gebruiken dan zijn aandeel. Een limit werkt wel altijd.

## Systeemverkeerstypen

NIOC kent standaard verkeerstypen zoals beheer, vMotion, vSAN, NFS, iSCSI, Fault Tolerance, vSphere Replication en virtuele machines. De VM-categorie kun je verder verdelen met netwerkresourcepools en per VM-adapter.

## Stappenplan

1. Controleer dat de Distributed Switch een versie heeft die NIOC versie 3 ondersteunt.
2. Open in de vSphere Client de switch en ga naar Configure, Resource Allocation, System traffic.
3. Bewerk een verkeerstype en stel shares, reservation en limit in.
4. Geef vMotion en storage hogere shares dan beheer, en reserveer een klein deel voor beheer zodat de host bereikbaar blijft.
5. Maak eventueel een netwerkresourcepool voor VM-verkeer en koppel poortgroepen eraan.

## Voorbeeld

Twee 10 Gbit/s-uplinks, verkeer verdeeld als beheer 25 shares, vMotion 50 shares, VM-verkeer 100 shares en iSCSI 100 shares. Bij een volle uplink krijgt VM-verkeer ongeveer 36 procent (100 van 275 shares). Zonder vMotion in dat moment krijgt het meer.

```powershell safe
Get-VDSwitch | Select-Object Name, Version
```

## Let op

- De som van alle reservations mag de beschikbare capaciteit van de uplinks niet overschrijden. vSphere laat maximaal 75 procent reserveren van de laagste linksnelheid.
- Een reservation bij VM's kan HA-herstarts of vMotion blokkeren als er niet genoeg bandbreedte vrij is.

## Controle achteraf

- Onder Resource Allocation staan de ingestelde waarden per verkeerstype.
- Test met een grote vMotion terwijl een VM netwerkverkeer genereert: de VM houdt voldoende doorvoer.
- Er verschijnen geen alarmen over niet te garanderen reservations.

---
id: virtualisatie-vds-lacp-lag
title: LACP-linkaggregatie (LAG) op een vSphere Distributed Switch
category: virtualisatie
subcategory: vmware vsphere
description: Stappenplan voor een LAG op de vDS in combinatie met de configuratie van de fysieke switch.
kind: procedure
platform: VMware vSphere, Cisco IOS
difficulty: gevorderd
tech: [vSphere, vDS, LACP, Cisco]
tags: [lacp, lag, link aggregation, etherchannel, port-channel, distributed switch, uplink, teaming]
wp: [B1-K2-W1, B1-K3-W1]
status: general
source: VMware vSphere documentatie | https://docs.vmware.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met LACP bundel je meerdere fysieke NIC's van een host tot één logische verbinding met de fysieke switch. Je krijgt meer bandbreedte en redundantie. Dit stappenplan beschrijft beide kanten: de vDS en de switch.

## Voorwaarden

- Een vSphere Distributed Switch (geen standard switch).
- Een switch die LACP ondersteunt, met poorten in dezelfde stack of MLAG-paar.
- Een onderhoudsvenster: bij een fout in de volgorde valt de host van het netwerk.

## Stappenplan

1. Maak op de fysieke switch een port-channel met LACP in active-modus.

```text
interface range GigabitEthernet1/0/1-2
 channel-group 5 mode active
```

2. Maak op de vDS een LAG: Configure, Settings, LACP, New. Kies naam, aantal poorten (gelijk aan het aantal NIC's per host), modus Active en een hashmethode die past bij de switch.
3. Zet in het teaming-beleid van de poortgroep de LAG als standby-uplink en de gewone uplinks als active.
4. Wijs per host de fysieke NIC's toe aan de LAG-poorten.
5. Zet in het teaming-beleid de LAG als active-uplink en de gewone uplinks op unused. Je kunt een LAG niet samen met losse uplinks als active gebruiken.
6. Verplaats hosts een voor een zodat een mislukking beperkt blijft.

## Controle op de host

```bash safe
esxcli network vswitch dvs vmware lacp config get
esxcli network vswitch dvs vmware lacp status get
```

Op de switch controleer je de bundel.

```text
show etherchannel summary
```

## Valkuilen

- Beide kanten moeten LACP doen. Staat een kant op statisch (`mode on`), dan komt de bundel niet op.
- Een afwijkende hashmethode geeft ongelijke verdeling, maar geen uitval.
- Vergeet bij een mislukte overstap niet via de console van de host de NIC's terug te zetten.

## Controle achteraf

- `lacp status get` meldt de LAG-poorten als gebundeld.
- `show etherchannel summary` toont de port-channel met vlag `P` bij beide poorten.
- Haal tijdens een test een kabel los: VM's blijven bereikbaar.
- De vSphere Client toont geen netwerkredundantiealarm.

---
id: virtualisatie-vds-port-mirroring-capture
title: Port mirroring op een vSphere Distributed Switch voor packet captures
category: virtualisatie
subcategory: vmware vsphere
description: Laat zien hoe je VM-verkeer spiegelt naar een analyse-VM of extern apparaat.
kind: procedure
platform: VMware vSphere
difficulty: gevorderd
tech: [vSphere, vDS, tcpdump, Wireshark]
tags: [port mirroring, spiegelen, packet capture, tcpdump, wireshark, distributed switch, analyse, troubleshooting]
wp: [B1-K2-W1, B1-K3-W2]
status: general
source: VMware vSphere documentatie | https://docs.vmware.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met port mirroring kopieer je het verkeer van een of meer VM-poorten naar een andere poort, zodat je het kunt analyseren zonder de bron-VM aan te raken. Dit is nuttig bij netwerkproblemen en beveiligingsonderzoek.

## Sessietypen

| Type | Bestemming |
| --- | --- |
| Distributed Port Mirroring | Poorten van VM's op dezelfde host |
| Remote Mirroring Source | Een uplink van de host, voor een switch met RSPAN |
| Remote Mirroring Destination | VM-poorten, ontvangt een gespiegeld VLAN |
| Encapsulated Remote Mirroring (L3) Source | Een IP-adres, bijvoorbeeld een capture-server |

Voor een analyse-VM op een andere host gebruik je het L3-type, omdat het gespiegelde verkeer dan via het netwerk gaat.

## Stappenplan

1. Open de vDS in de vSphere Client en ga naar Configure, Settings, Port Mirroring, New.
2. Kies het sessietype en geef een naam.
3. Stel bij de eigenschappen in: status Enabled, richting van het verkeer (ingress, egress of beide) en eventueel de pakketlengte en samplingsnelheid.
4. Kies als bron de poort-ID's of poortgroep van de te onderzoeken VM.
5. Kies als bestemming de poort van de analyse-VM, of een IP-adres bij een L3-sessie.
6. Sla op en activeer de sessie.

## Capturen op de analyse-VM

```bash change admin
tcpdump -i ens192 -nn -s 0 -w /var/tmp/spiegel.pcap
```

Open het bestand daarna in Wireshark. Gebruik een filter om de omvang te beperken, bijvoorbeeld `host 10.0.0.25`.

## Waarschuwingen

- Gespiegeld verkeer kan wachtwoorden en persoonsgegevens bevatten. Beperk de toegang tot de analyse-VM en wis captures na afloop.
- Een volle poortspiegel kan de bestemmingspoort verzadigen. Gebruik sampling of een korte duur.
- Schakel de sessie uit als je klaar bent.

## Controle achteraf

- De sessie staat op Enabled en toont de juiste bron en bestemming.
- Op de analyse-VM zie je pakketten van de bron-VM in de capture.
- Na het uitzetten van de sessie komt er geen gespiegeld verkeer meer binnen.
- De pcap is veilig opgeslagen of verwijderd.

---
id: virtualisatie-vswitch-traffic-shaping
title: Traffic shaping op vSphere standard en distributed switches
category: virtualisatie
subcategory: vmware vsphere
description: Beschrijft gemiddelde bandbreedte, piek en burst-instellingen per poortgroep.
kind: reference
platform: VMware vSphere
difficulty: gemiddeld
tech: [vSphere, vSwitch, vDS]
tags: [traffic shaping, average bandwidth, peak bandwidth, burst size, egress, ingress, poortgroep, esxcli]
wp: [B1-K2-W1, B1-K3-W1]
status: general
source: VMware vSphere documentatie | https://docs.vmware.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met traffic shaping begrens je hoeveel bandbreedte een poort mag gebruiken. Zo voorkom je dat een VM met een backup of download de uplink vol trekt.

## Parameters

| Instelling | Betekenis |
| --- | --- |
| Status | Shaping aan of uit |
| Average bandwidth | Toegestane gemiddelde snelheid in kbit/s |
| Peak bandwidth | Maximale snelheid tijdens een burst in kbit/s |
| Burst size | Maximale hoeveelheid data in KB die op piekniveau mag |

De piek moet minimaal gelijk zijn aan het gemiddelde. De burst werkt als een emmer: staat het verkeer onder het gemiddelde, dan bouwt de poort tegoed op, dat later op piekniveau wordt gebruikt.

## Verschil tussen switchtypen

| Switch | Richting |
| --- | --- |
| Standard switch | Alleen uitgaand (egress) vanaf de switch |
| Distributed switch | Inkomend (ingress) en uitgaand (egress) |

De instelling geldt per poort. Een poortgroep met tien VM's en een limiet van 100 Mbit/s geeft elke VM dus 100 Mbit/s, niet 100 Mbit/s in totaal.

## Instellen

In de vSphere Client open je de poortgroep, kies Edit Settings en ga naar Traffic shaping. Zet de status op Enabled en vul de drie waarden in. Op een standard switch kun je ook op switch-niveau een standaardwaarde zetten die een poortgroep overschrijft.

## Inspectie op de host

```bash safe
esxcli network vswitch standard policy shaping get -v vSwitch0
esxcli network vswitch standard portgroup policy shaping get -p "VM Network"
```

## Voorbeeld

Een poortgroep voor testmachines krijgt average 50000 kbit/s, peak 100000 kbit/s en burst 102400 KB. Een VM die kort veel stuurt haalt tot 100 Mbit/s, maar gemiddeld blijft hij op 50 Mbit/s.

## Valkuilen

- Shaping regelt per poort, niet per host of uplink. Voor eerlijke verdeling over verkeerstypen gebruik je Network I/O Control.
- Te lage waarden kunnen vMotion of beheerverkeer vertragen als dit dezelfde poortgroep deelt.

## Controle achteraf

- `shaping get` toont de ingestelde waarden en status.
- Een doorvoertest (bijvoorbeeld iperf3) haalt na de burst het gemiddelde.
- Poortgroepen zonder shaping zijn ongewijzigd.

---
id: virtualisatie-vsphere-vcls-cluster-services
title: vSphere Cluster Services (vCLS): wat de vCLS-VM's doen en hoe je ermee omgaat
category: virtualisatie
subcategory: vmware vsphere
description: Verklaart de systeem-VM's die DRS ondersteunen en hoe je ze bij onderhoud behandelt.
kind: concept
platform: VMware vSphere 7.0 U1 en nieuwer
difficulty: gemiddeld
tech: [vSphere, vCenter, DRS, vCLS]
tags: [vcls, cluster services, drs, retreat mode, agent vm, onderhoud, vcenter, cluster]
wp: [B1-K2-W1, B1-K3-W1]
status: general
source: VMware vSphere documentatie | https://docs.vmware.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Sinds vSphere 7.0 Update 1 maakt vCenter in elk cluster kleine systeem-VM's aan met de naam vCLS. Ze zorgen dat clusterfuncties zoals DRS blijven werken, ook als vCenter tijdelijk niet beschikbaar is. Dit artikel legt uit wat je ermee moet en niet moet doen.

## Eigenschappen

| Onderwerp | Waarde |
| --- | --- |
| Aantal | Maximaal drie per cluster, minder bij kleine clusters |
| Naam | `vCLS-` gevolgd door een ID |
| Grootte | 1 vCPU, ongeveer 128 MB geheugen, kleine schijf |
| Beheerd door | vCenter, niet door jou |
| Nodig voor | DRS en andere clusterservices |

De VM's verschijnen in een eigen map en tellen niet mee voor je gewone VM-beheer.

## Wat je wel en niet doet

- Zet ze niet zelf uit en verwijder ze niet. vCenter maakt ze opnieuw aan.
- Pas ze niet aan en maak er geen snapshots van.
- Bij onderhoud van een host zet je de host gewoon in maintenance mode. vCenter verplaatst of beheert de vCLS-VM's zelf. Blijft de host hangen, controleer dan op een vCLS-VM die niet kan verhuizen.
- Je kunt de gewenste datastore voor vCLS aangeven onder Cluster, Configure, vSphere Cluster Services.

## Retreat mode

Moet je vCLS tijdelijk uitzetten, bijvoorbeeld bij het uitschakelen van een volledig cluster of voor herstel, gebruik dan retreat mode. In vCenter stel je een geavanceerde instelling in.

```text
config.vcls.clusters.<cluster-id>.enabled = false
```

De cluster-ID vind je in de URL van het cluster (vorm `domain-c<nummer>`). Zet de waarde terug op `true` om vCLS te herstellen. Zolang retreat mode actief is, werkt DRS niet. HA blijft werken.

## Inspectie

```powershell safe
Get-VM -Name "vCLS*" | Select-Object Name, PowerState, VMHost
```

## Controle achteraf

- Het cluster toont de vCLS-VM's als ingeschakeld, in de eigen map.
- De cluster services hebben de status Healthy.
- DRS verdeelt weer VM's na afloop van onderhoud of retreat mode.
- Je hebt de retreat-mode-instelling teruggezet als je die gebruikte.

---
id: virtualisatie-vsphere-ha-vmcp-proactive-ha
title: vSphere HA VM Component Protection en Proactive HA
category: virtualisatie
subcategory: vmware vsphere
description: Beschrijft hoe HA reageert op storageverlies en op voorspelde hardwarestoringen.
kind: concept
platform: VMware vSphere
difficulty: gevorderd
tech: [vSphere, HA, DRS, VMCP]
tags: [vmcp, proactive ha, apd, pdl, all paths down, permanent device loss, quarantine, ha, cluster]
wp: [B1-K2-W1, B1-K3-W1]
status: general
source: VMware vSphere documentatie | https://docs.vmware.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gewone vSphere HA herstart VM's als een host uitvalt. Twee uitbreidingen dekken situaties die daarbuiten vallen: VM Component Protection (VMCP) bij storageverlies en Proactive HA bij hardware die slecht gaat voordat het uitvalt.

## VM Component Protection

VMCP reageert op twee storagetoestanden.

| Toestand | Betekenis |
| --- | --- |
| PDL (Permanent Device Loss) | De storage meldt dat het device definitief weg is |
| APD (All Paths Down) | Alle paden zijn weg, het is onbekend of dat tijdelijk is |

Instellen: Cluster, Configure, vSphere Availability, Edit, Failures and Responses. Per toestand kies je Disabled, Issue events of Power off and restart VMs. Bij APD kies je bovendien tussen conservatief en agressief herstarten: conservatief herstart alleen als er een host is waar de VM kan draaien, agressief doet het ook zonder die zekerheid.

Bij APD geldt eerst de APD-timeout van de host (standaard 140 seconden), daarna een extra wachttijd voordat HA ingrijpt. Voor een herstart heeft HA een host nodig die de datastore nog wel ziet.

## Proactive HA

Proactive HA werkt samen met DRS en een health provider van de hardwarefabrikant die in vCenter is geregistreerd. Meldt de provider een verslechterde voeding of ventilator, dan verplaatst HA VM's weg voordat de host uitvalt.

| Instelling | Opties |
| --- | --- |
| Automation level | Manual of Automated |
| Remediation | Quarantine mode, Maintenance mode of een mix per ernstniveau |

Quarantine mode vermijdt de host voor nieuwe VM's en verplaatst VM's als de prestaties niet in gevaar komen. Maintenance mode verplaatst alles.

## Voorbeeld

Een server meldt een uitgevallen voeding (moderate): in de mixmodus gaat de host in quarantaine. Bij een tweede fout (severe) gaat hij in maintenance mode.

## Vereisten

- vSphere HA is ingeschakeld; Proactive HA vraagt daarnaast om DRS.
- Voor Proactive HA is de plug-in van de hardwarefabrikant geinstalleerd en gekoppeld.

## Controle achteraf

- Onder vSphere Availability staan VMCP en Proactive HA op de gekozen waarden.
- Hosts tonen de gezondheidsstatus van de provider.
- Testen op een testcluster door bijvoorbeeld het pad naar een testdatastore te verbreken of een provider-simulatie te gebruiken, nooit op productie.
- Events melden een herstart of verplaatsing zoals bedoeld.

---
id: virtualisatie-vsphere-ha-restart-priority-orchestration
title: Herstartvolgorde en VM-afhankelijkheden in vSphere HA instellen
category: virtualisatie
subcategory: vmware vsphere
description: Laat zien hoe je restart priority en orchestration gebruikt zodat kritieke VM's eerst starten.
kind: procedure
platform: VMware vSphere
difficulty: gevorderd
tech: [vSphere, HA, PowerCLI]
tags: [restart priority, orchestration, ha, vm override, dependency rule, vm groep, herstart, volgorde]
wp: [B1-K2-W1, B1-K3-W1]
status: general
source: VMware vSphere documentatie | https://docs.vmware.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Na een hostuitval herstart vSphere HA de getroffen VM's. Standaard gebeurt dat zonder logische volgorde. Met restart priority en dependency rules zorg je dat bijvoorbeeld de domeincontroller en database starten voor de applicatieserver.

## Restart priority

Elke VM krijgt een prioriteit. Het cluster heeft een standaard (Medium); per VM kun je afwijken.

| Prioriteit | Gebruik |
| --- | --- |
| Highest of High | Domeincontrollers, DNS, DHCP, databases |
| Medium | Applicatieservers |
| Low of Lowest | Test en ontwikkeling |
| Disabled | VM wordt niet herstart |

## Stappenplan

1. Ga naar Cluster, Configure, Configuration, VM Overrides en kies Add.
2. Selecteer de VM's en zet VM restart priority op de gewenste waarde.
3. Ga naar Cluster, Configure, vSphere Availability, Edit, Failures and Responses, Restart priority en kies de voorwaarde waarna de volgende prioriteitsgroep start: resources toegewezen, VM ingeschakeld, guest heartbeat gedetecteerd of applicatie-heartbeat gedetecteerd.
4. Stel bij Additional delay eventueel een wachttijd in en controleer de timeout. Na die timeout start HA de volgende groep toch.
5. Wil je een harde afhankelijkheid, maak dan VM-groepen aan onder VM/Host Rules en voeg een afhankelijkheidsregel toe waarbij de ene groep van de andere afhangt.

## Voorbeeld

| Groep | Prioriteit | Voorwaarde |
| --- | --- | --- |
| DC01, DNS01 | Highest | Guest heartbeat |
| SQL01 | High | Guest heartbeat |
| APP01, APP02 | Medium | VM ingeschakeld |

## Met PowerCLI

```powershell change admin
Set-VM -VM "SQL01" -HARestartPriority High
Get-VM -Name "DC01","SQL01","APP01" | Select-Object Name, HARestartPriority
```

PowerCLI kent hierbij de waarden Low, Medium en High; voor Highest en Lowest gebruik je de vSphere Client.

## Let op

- De volgorde geldt voor herstarts na een hostuitval, niet voor een geplande afsluiting of vMotion.
- Zonder VMware Tools krijg je geen guest heartbeat; kies dan een andere voorwaarde.
- Een te lange timeout vertraagt het herstel van de rest.

## Controle achteraf

- De VM Overrides tonen de verwachte prioriteiten.
- Test op een testcluster: zet een host in een gecontroleerde storing en volg in Tasks and Events de volgorde.
- Kritieke VM's starten voor de applicatieservers.
- De documentatie van de volgorde is bijgewerkt voor de beheerders.
