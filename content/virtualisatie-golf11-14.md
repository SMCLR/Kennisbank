---
id: virt-libvirt-autostart-libvirt-guests
title: KVM-VM's automatisch starten en netjes afsluiten met virsh autostart en libvirt-guests
category: virtualisatie
subcategory: KVM en libvirt
description: Zorgen dat VM's met de host meestarten en bij een herstart van de host gecontroleerd stoppen of suspenden.
kind: procedure
platform: Linux / KVM met libvirt
difficulty: beginner
tech: [KVM, libvirt, virsh, systemd]
tags: [libvirt, virsh, autostart, libvirt-guests, kvm, shutdown, suspend]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: libvirt | https://libvirt.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Na een herstart van de KVM-host wil je dat de belangrijke VM's vanzelf terugkomen en dat ze bij het afsluiten van de host netjes stoppen in plaats van hard te worden uitgezet. Twee onderdelen regelen dat: de autostart-vlag per VM en de service `libvirt-guests`.

## Autostart per VM instellen

```bash
virsh list --all --autostart
virsh autostart webserver01
virsh dominfo webserver01 | grep -i autostart
virsh autostart --disable webserver01
```

`virsh autostart` maakt een verwijzing aan in `/etc/libvirt/qemu/autostart/`. De VM wordt gestart zodra `libvirtd` opstart. Dit geldt voor VM's in de systeemverbinding (`qemu:///system`); gebruik je een gebruikerssessie, dan werkt dit anders.

## Netjes afsluiten met libvirt-guests

De service `libvirt-guests` leest een configuratiebestand: `/etc/default/libvirt-guests` op Debian en Ubuntu, `/etc/sysconfig/libvirt-guests` op RHEL-achtige systemen.

| Instelling | Betekenis |
| --- | --- |
| `ON_BOOT=start` | Start VM's die actief waren toen de host stopte |
| `ON_BOOT=ignore` | Start niets via deze service |
| `ON_SHUTDOWN=shutdown` | Stuur een ACPI-afsluitverzoek aan elke gast |
| `ON_SHUTDOWN=suspend` | Bewaar de geheugentoestand en hervat later |
| `SHUTDOWN_TIMEOUT=300` | Seconden wachten voordat de service opgeeft |
| `PARALLEL_SHUTDOWN=4` | Aantal gasten dat tegelijk stopt |

```bash
sudo nano /etc/default/libvirt-guests
sudo systemctl enable --now libvirt-guests
systemctl status libvirt-guests
```

Bij `shutdown` moet de gast het ACPI-verzoek ook echt afhandelen. Een VM zonder werkende ACPI of guest agent blijft draaien tot de time-out en wordt daarna hard gestopt. Kies voor `suspend` alleen als er voldoende schijfruimte is voor de opgeslagen geheugenstatus.

## Aandachtspunten

- Zet de time-out hoger dan de afsluittijd van je zwaarste VM, bijvoorbeeld een database.
- Autostart en `ON_BOOT=start` kunnen elkaar overlappen. Dat is niet erg, een draaiende VM wordt niet nogmaals gestart.
- Controleer na een herstart wat er gebeurde met `journalctl -u libvirt-guests`.

## Controle achteraf

1. `virsh list --all --autostart` toont de VM's die je wilt laten starten.
2. `systemctl is-enabled libvirt-guests` geeft `enabled`.
3. Herstart de host in een onderhoudsvenster: de VM's komen terug en `journalctl -u libvirt-guests -b -1` toont dat ze gecontroleerd zijn gestopt.

---
id: virt-kvm-sriov-virtual-functions
title: SR-IOV-virtual functions aanmaken en aan KVM-VM's toewijzen
category: virtualisatie
subcategory: KVM en libvirt
description: VF's activeren op een Linux-host en via libvirt als netwerkinterface aan een VM geven.
kind: procedure
platform: Linux / KVM met libvirt
difficulty: gevorderd
tech: [KVM, libvirt, SR-IOV, PCI passthrough]
tags: [sriov, virtual-function, vf, passthrough, iommu, libvirt, netwerkkaart]
wp: [B1-K2-W1, P2-K1-W1]
status: general
source: libvirt | https://libvirt.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met SR-IOV splitst een geschikte netwerkkaart zichzelf in een fysieke functie (PF) en meerdere virtual functions (VF's). Een VF geef je rechtstreeks aan een VM, zodat verkeer de software-bridge van de host omzeilt. Dat levert lage latency en lage cpu-belasting op, maar de VM is dan gebonden aan die fysieke kaart.

## Voorwaarden

- Kaart en firmware ondersteunen SR-IOV, en het is aangezet in het BIOS naast VT-d of AMD-Vi.
- IOMMU is actief op de host, bijvoorbeeld met de kernelparameter `intel_iommu=on` of `amd_iommu=on`.

## VF's aanmaken

```bash
lspci | grep -i ethernet
cat /sys/class/net/enp3s0f0/device/sriov_totalvfs
echo 4 | sudo tee /sys/class/net/enp3s0f0/device/sriov_numvfs
lspci | grep -i "virtual function"
ip link show enp3s0f0
```

De naam `enp3s0f0` is een voorbeeld. Wil je het aantal wijzigen, zet `sriov_numvfs` dan eerst op `0` en daarna op de nieuwe waarde. De instelling verdwijnt na een herstart; leg hem vast in een udev-regel of een systemd-service die bij het opstarten draait.

Een vast MAC-adres per VF voorkomt dat het adres bij elke start wisselt:

```bash
sudo ip link set enp3s0f0 vf 0 mac 52:54:00:aa:bb:01
```

## VF aan de VM geven

Zoek het PCI-adres van de VF met `lspci` en voeg dit blok toe in `virsh edit <vm>`, onder `<devices>`:

```xml
<interface type='hostdev' managed='yes'>
  <mac address='52:54:00:aa:bb:01'/>
  <source>
    <address type='pci' domain='0x0000' bus='0x03' slot='0x10' function='0x0'/>
  </source>
</interface>
```

Start de VM en configureer binnen de gast het netwerk. De gast heeft het driverpakket voor de VF nodig; veel Linux-kernels brengen dat mee.

## Beperkingen

| Aspect | Gevolg |
| --- | --- |
| Live migratie | Meestal niet mogelijk met een toegewezen VF |
| Host-firewall | Verkeer van de VF komt niet langs de host-bridge |
| Aantal VF's | Beperkt door kaart en driver |

## Controle achteraf

1. In de gast toont `ip link` een nieuwe interface met het ingestelde MAC-adres.
2. Op de host toont `ip link show enp3s0f0` onder de PF de regel `vf 0` met dat MAC-adres.
3. `virsh dumpxml <vm>` bevat het `hostdev`-blok en de VM start zonder foutmelding.

---
id: virt-proxmox-realms-tweefactor
title: Proxmox VE-authenticatie: realms (PAM, PVE, LDAP, AD) en tweefactorauthenticatie
category: virtualisatie
subcategory: Proxmox VE
description: Verschillende aanmeldbronnen koppelen en TOTP of WebAuthn voor beheerders inschakelen.
kind: concept
platform: Proxmox VE 8
difficulty: gemiddeld
tech: [Proxmox VE, LDAP, Active Directory, TOTP, WebAuthn]
tags: [proxmox, realm, pam, ldap, active-directory, totp, webauthn, 2fa, pveum]
wp: [B1-K2-W1, B1-K2-W2]
status: general
source: Proxmox VE-documentatie | https://pve.proxmox.com/pve-docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een gebruiker in Proxmox VE bestaat altijd binnen een realm. Het realm bepaalt waar het wachtwoord wordt gecontroleerd. Dit artikel legt de beschikbare realms uit en laat zien hoe je tweefactorauthenticatie voor beheerders aanzet.

## De realms

| Realm | Gebruikersnaam | Wachtwoord gecontroleerd door |
| --- | --- | --- |
| Linux PAM | `root@pam` | Het besturingssysteem van de host |
| Proxmox VE authentication server | `jan@pve` | Proxmox zelf (opgeslagen in het cluster) |
| LDAP | `jan@ldap-bedrijf` | Een LDAP-server |
| Microsoft Active Directory | `jan@ad-bedrijf` | Een domeincontroller |
| OpenID Connect | `jan@oidc-bedrijf` | Een externe identity provider |

Je beheert realms onder Datacenter, Permissions, Realms. Voor LDAP en AD vul je serveradres, basis-DN en een bind-account in. Met de optie voor synchronisatie haal je gebruikers en groepen op; vanaf de opdrachtregel gebruik je `pveum realm sync <realm>`. Rechten worden daarna nog steeds in Proxmox toegekend, niet in de externe map.

```bash
pveum realm list
pveum user list
```

## Tweefactorauthenticatie

Onder Datacenter, Permissions, Two Factor voeg je een tweede factor toe voor een gebruiker. Ondersteunde typen zijn TOTP (authenticator-app), WebAuthn (beveiligingssleutel), herstelcodes en Yubico OTP.

Voor WebAuthn stel je eerst onder Datacenter, Options, WebAuthn Settings de naam, de URL-herkomst en het ID in. Die waarden moeten overeenkomen met de domeinnaam waarmee beheerders de webinterface openen.

Praktische adviezen:

- Maak altijd herstelcodes aan en bewaar ze buiten de Proxmox-host.
- Houd `root@pam` in de nood bereikbaar via de console van de host, zodat een kwijtgeraakte sleutel geen blokkade wordt.
- Een beheerder kan de tweede factor van een andere gebruiker verwijderen in dezelfde Two Factor-weergave.
- Kies voor service-accounts API-tokens in plaats van een gebruiker met tweede factor.

## Controle achteraf

1. `pveum realm list` toont het nieuwe realm.
2. Aanmelden met een gebruiker uit het realm lukt en de gebruiker ziet alleen wat de rolrechten toestaan.
3. Bij aanmelden met een gebruiker met TOTP of WebAuthn vraagt de loginpagina om de tweede factor.

---
id: virt-proxmox-acme-certificaat
title: De Proxmox VE-webinterface voorzien van een Let's Encrypt-certificaat via ACME
category: virtualisatie
subcategory: Proxmox VE
description: ACME-account en plugin instellen met HTTP- of DNS-validatie zodat het certificaat automatisch vernieuwt.
kind: procedure
platform: Proxmox VE 8
difficulty: gemiddeld
tech: [Proxmox VE, ACME, Let's Encrypt, pvenode]
tags: [proxmox, acme, letsencrypt, certificaat, tls, dns-challenge, http-challenge, pvenode]
wp: [B1-K2-W1, B1-K3-W1]
status: general
source: Proxmox VE-documentatie | https://pve.proxmox.com/pve-docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Standaard gebruikt de webinterface op poort 8006 een zelfondertekend certificaat, waarover elke browser klaagt. Met ACME vraagt de Proxmox-node zelf een vertrouwd certificaat aan en vernieuwt het.

## Voorwaarden

- De node heeft een naam in DNS, bijvoorbeeld `pve.example.com`.
- Voor HTTP-validatie moet poort 80 van buiten bereikbaar zijn. Voor een intern systeem is DNS-validatie praktischer.
- De tijd van de node klopt.

## Stappen in de webinterface

1. Ga naar Datacenter, ACME en kies Add onder Accounts. Geef een naam, een e-mailadres en de directory (Let's Encrypt of de staging-omgeving) en accepteer de voorwaarden. Test eerst met staging om limieten te sparen.
2. Alleen voor DNS-validatie: voeg onder Challenge Plugins een plugin toe met je DNS-provider en de bijbehorende API-gegevens.
3. Ga naar de node, System, Certificates. Kies bij ACME de optie Add, selecteer type en plugin, en vul het domein in.
4. Kies Order Certificates Now.

## Dezelfde stappen met de opdrachtregel

```bash
pvenode acme account register default beheer@example.com
pvenode config set --acme account=default
pvenode config set --acmedomain0 domain=pve.example.com
pvenode acme cert order
```

Bij een DNS-plugin geef je in `acmedomain0` ook `plugin=<naam>` mee. De HTTP-methode (standalone) gebruikt tijdelijk poort 80 op de node.

## Vernieuwing

Proxmox controleert het certificaat via een dagelijkse taak en vernieuwt het ruim voor het verloopt. Je hoeft zelf geen cron-taak aan te maken. Mislukt een vernieuwing, dan staat dat in de taaklog en in de notificaties.

## Controle achteraf

1. Onder Certificates van de node toont `pveproxy-ssl.pem` de uitgever Let's Encrypt en een einddatum.
2. De browser toont op `https://pve.example.com:8006` geen waarschuwing meer.
3. `pvenode cert info` toont dezelfde gegevens op de opdrachtregel.

---
id: virt-proxmox-notificaties-smtp
title: Proxmox VE-notificaties instellen: SMTP, Gotify en webhooks
category: virtualisatie
subcategory: Proxmox VE
description: Notification targets en matchers configureren zodat back-up- en storingsmeldingen bij de juiste beheerder komen.
kind: procedure
platform: Proxmox VE 8
difficulty: gemiddeld
tech: [Proxmox VE, SMTP, Gotify, webhook]
tags: [proxmox, notificaties, smtp, gotify, webhook, matcher, target, back-up]
wp: [B1-K2-W1, B1-K3-W2]
status: general
source: Proxmox VE-documentatie | https://pve.proxmox.com/pve-docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Proxmox VE stuurt meldingen over onder meer back-ups, replicatie, updates en fencing. Het notificatiesysteem bestaat uit twee delen: targets (waar een melding heen gaat) en matchers (welke meldingen naar welk target gaan). Zo ontvangt de back-upbeheerder alleen back-upmeldingen en het meldkanaal alleen storingen.

## Onderdelen

| Onderdeel | Uitleg |
| --- | --- |
| Target Sendmail | Verstuurt mail via de lokale mailserver van de host (Postfix) |
| Target SMTP | Verstuurt mail rechtstreeks via een SMTP-server met eigen aanmeldgegevens |
| Target Gotify | Pusht naar een Gotify-server met een app-token |
| Target Webhook | Roept een HTTP-adres aan, bijvoorbeeld voor een chatdienst |
| Matcher | Regel op ernst, veld of tijdstip die een of meer targets kiest |

Welke targettypen beschikbaar zijn, hangt af van je Proxmox-versie. Controleer dat in het menu.

## Instellen

1. Ga naar Datacenter, Notifications.
2. Voeg onder Notification Targets een target toe, bijvoorbeeld SMTP met server, poort, versleuteling, afzenderadres en ontvangers. Sla wachtwoorden of tokens alleen op in dit formulier, nooit in scripts.
3. Kies Test. De melding moet binnen enkele seconden aankomen.
4. Voeg onder Notification Matchers een matcher toe, bijvoorbeeld op ernst `error`, en koppel het target.
5. Open het back-upjob onder Datacenter, Backup en laat de notificatiemodus op het notificatiesysteem staan, zodat de matchers gelden.

Standaard bestaan er een target `mail-to-root` en een matcher `default-matcher`. Meldingen gaan daardoor naar het e-mailadres van `root@pam`, dat je onder Datacenter, Permissions, Users instelt.

## Beheerstips

- Maak per team een eigen matcher, zodat het niet alle meldingen ontvangt.
- Gebruik voor een time-out of mislukte job een matcher op ernst `error` of `warning`.
- De instellingen staan in `/etc/pve/notifications.cfg`. Geheimen staan in een aparte, beperkt leesbare file.

## Controle achteraf

1. De testmelding van elk target komt aan.
2. Een handmatig gestart back-upjob stuurt een melding naar het juiste kanaal.
3. Meldingen die niet bij een matcher passen, komen niet bij onbedoelde ontvangers.

---
id: virt-proxmox-node-uit-cluster-verwijderen
title: Een node veilig uit een Proxmox VE-cluster verwijderen met pvecm delnode
category: virtualisatie
subcategory: Proxmox VE
description: Voorbereiding, uitvoering en opruimen van restanten wanneer een clusternode definitief verdwijnt.
kind: procedure
platform: Proxmox VE 8
difficulty: gevorderd
tech: [Proxmox VE, Corosync, pvecm]
tags: [proxmox, cluster, pvecm, delnode, corosync, quorum, node, verwijderen]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: Proxmox VE-documentatie | https://pve.proxmox.com/pve-docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Soms verdwijnt een node voorgoed uit een cluster, bijvoorbeeld bij hardwarevervanging. Gebeurt dat in de verkeerde volgorde, dan blijft er een spookknooppunt achter of ontstaat er een tweede, verward cluster. Dit artikel beschrijft de gecontroleerde route.

## Voorbereiding

1. Verplaats alle VM's en containers van de node naar andere nodes, of maak er een back-up van.
2. Haal de node uit HA-groepen en verwijder replicatiejobs die naar of van de node lopen.
3. Controleer of de resterende nodes quorum houden: `pvecm status`. Met drie nodes blijven twee over, wat werkt maar geen ruimte meer geeft voor een volgende storing. Overweeg een QDevice.
4. Sluit de te verwijderen node af en zet hem niet meer aan in hetzelfde netwerk met zijn oude clusterinstellingen.

## Uitvoering

Voer dit uit op een andere node van het cluster:

```bash
pvecm nodes
pvecm delnode pve03
pvecm status
```

De naam `pve03` is een voorbeeld. Daarna staan de gegevens van de node nog in het clusterbestandssysteem, zichtbaar onder `/etc/pve/nodes/pve03`.

## Restanten opruimen

Controleer eerst dat er geen VM-configuraties meer staan die je nog nodig hebt.

```bash
ls /etc/pve/nodes/pve03/qemu-server
```

Waarschuwing: het volgende verwijdert de configuratiemap van de oude node definitief.

```bash
rm -r /etc/pve/nodes/pve03
```

Verwijder ook een eventuele regel van de node in `/etc/pve/priv/known_hosts` en in `/etc/pve/priv/authorized_keys` als die er nog staat.

## Hergebruik van de oude node

Gebruik hem niet zomaar opnieuw. De veiligste weg is een schone herinstallatie met een nieuwe naam of dezelfde naam na verwijdering, en daarna opnieuw toevoegen met `pvecm add`. De handleiding beschrijft ook een methode om een node los te maken zonder herinstallatie, maar die vraagt zorgvuldig werk en een back-up.

## Controle achteraf

1. `pvecm nodes` toont de verwijderde node niet meer.
2. De webinterface toont hem niet meer in de boomstructuur.
3. `pvecm status` meldt quorum, en de resterende nodes werken normaal.

---
id: virt-proxmox-datacenter-manager
title: Proxmox Datacenter Manager: meerdere Proxmox-omgevingen centraal beheren
category: virtualisatie
subcategory: Proxmox VE
description: Wat PDM biedt voor overzicht en migratie tussen losse nodes en clusters.
kind: concept
platform: Proxmox Datacenter Manager
difficulty: gemiddeld
tech: [Proxmox Datacenter Manager, Proxmox VE, Proxmox Backup Server]
tags: [proxmox, pdm, datacenter-manager, multi-cluster, remote, migratie, overzicht]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: Proxmox | https://www.proxmox.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een cluster in Proxmox VE beheert nodes die samen één cluster vormen. Heb je meerdere losse nodes of clusters, bijvoorbeeld per locatie of per klant, dan is er geen gezamenlijk overzicht. Proxmox Datacenter Manager (PDM) is een apart product van Proxmox dat die omgevingen centraal samenbrengt.

## Wat het is en wat niet

| Eigenschap | PDM |
| --- | --- |
| Installatie | Eigen installatie-ISO of pakket op een eigen Debian-systeem, los van je clusters |
| Verbinding | Per omgeving een remote, via de API van Proxmox VE of Proxmox Backup Server |
| Doel | Overzicht van resources, status en acties over meerdere omgevingen |
| Migratie | Verplaatsen van VM's of containers tussen losse omgevingen |
| Geen | Geen vervanging van het clusterbeheer en geen gezamenlijk quorum |

PDM is nieuwer dan Proxmox VE en ontwikkelt zich snel. Controleer in de releasenotes van je versie welke functies stabiel zijn voordat je erop rekent in productie.

## Aanpak voor een eerste kennismaking

1. Installeer PDM op een aparte VM of server, niet op een van de te beheren nodes.
2. Maak op elke Proxmox VE-omgeving een gebruiker of API-token met alleen de rechten die PDM nodig heeft. Gebruik geen `root@pam`.
3. Voeg in PDM de omgeving toe als remote, met adres en token. Controleer het certificaat-vingerafdruk bij de eerste verbinding.
4. Bekijk het overzicht met status, gebruik en lopende taken van alle remotes.

## Beveiliging

PDM krijgt toegang tot meerdere omgevingen en is daardoor een waardevol doelwit. Beperk de toegang tot de webinterface, gebruik tweefactorauthenticatie voor beheerders en geef tokens de minste rechten. Een remote migratie vraagt bovendien rechten op beide kanten, dus kies die per taak.

## Wanneer is PDM zinvol

- Meerdere clusters of losse nodes op verschillende locaties.
- Behoefte aan één plek voor overzicht in plaats van veel browsertabs.
- Het regelmatig verplaatsen van workloads tussen omgevingen.

Heb je één cluster, dan voegt PDM weinig toe boven de webinterface van het cluster zelf.

## Controle achteraf

1. Elke remote staat in PDM met de status online.
2. De tokens op de remotes hebben alleen de bedoelde rechten.
3. Een testmigratie van een kleine, onbelangrijke VM tussen twee omgevingen slaagt.

---
id: virt-proxmox-docker-in-lxc
title: Docker draaien in een Proxmox-LXC-container: nesting, keyctl en risico's
category: virtualisatie
subcategory: Proxmox VE
description: Welke containeropties nodig zijn en wanneer een VM de veiligere keuze is voor Docker.
kind: procedure
platform: Proxmox VE 8
difficulty: gemiddeld
tech: [Proxmox VE, LXC, Docker]
tags: [proxmox, lxc, docker, nesting, keyctl, unprivileged, container, isolatie]
wp: [B1-K2-W1, B1-K3-W1]
status: general
source: Proxmox VE-documentatie | https://pve.proxmox.com/pve-docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Docker werkt in een Proxmox-LXC-container, maar niet met de standaardinstellingen. Dit artikel laat zien welke opties je aanzet, wat je daarmee inlevert en wanneer een VM beter past.

## Opties aanzetten

In de webinterface: selecteer de container, Options, Features, en vink Nesting en keyctl aan. Op de opdrachtregel van de host:

```bash
pct set 101 --features nesting=1,keyctl=1
pct reboot 101
```

`101` is het containernummer. Gebruik waar mogelijk een unprivileged container. Voor Docker zijn beide opties meestal nodig; de handleiding noemt `keyctl` uitdrukkelijk voor unprivileged containers.

## Installeren en testen

Installeer Docker in de container volgens de instructies voor het gebruikte besturingssysteem en test daarna:

```bash
docker run --rm hello-world
```

## Risico's en beperkingen

| Onderwerp | Gevolg |
| --- | --- |
| Gedeelde kernel | Een kernelprobleem treft host en alle containers |
| Nesting | Meer functies zichtbaar in de container, dus een groter aanvalsoppervlak |
| Opslag | Docker-opslagdrivers kunnen zich anders gedragen op ZFS of andere backends |
| Updates | Een kernel-, AppArmor- of Docker-update kan het gedrag veranderen |
| Back-up | Snapshots en back-ups van de container bevatten de hele containeropslag |
| Migratie | Een LXC-container migreer je niet live |

De Proxmox-handleiding adviseert applicatiecontainers zoals Docker bij voorkeur in een QEMU-VM te draaien. Een VM heeft een eigen kernel en isoleert sterker.

## Wanneer kies je wat

- Een kleine, vertrouwde dienst in een thuislab of testomgeving: LXC met nesting kan werken.
- Meerdere diensten, onbetrouwbare images, of eisen aan isolatie, live migratie of ondersteuning: gebruik een VM.
- Geef de container nooit privileged-rechten alleen om een foutmelding te omzeilen.

## Controle achteraf

1. `pct config 101` toont `features: keyctl=1,nesting=1`.
2. `docker run --rm hello-world` geeft in de container de welkomsttekst.
3. De container draait unprivileged, zichtbaar aan `unprivileged: 1` in dezelfde configuratie.

---
id: virt-proxmox-etc-pve-pmxcfs-backup
title: Proxmox VE-hostconfiguratie en /etc/pve (pmxcfs) back-uppen en herstellen
category: virtualisatie
subcategory: Proxmox VE
description: Hoe het clusterbestandssysteem werkt en welke bestanden je bewaart om een host opnieuw op te bouwen.
kind: procedure
platform: Proxmox VE 8
difficulty: gevorderd
tech: [Proxmox VE, pmxcfs, SQLite, tar]
tags: [proxmox, pmxcfs, etc-pve, config-db, back-up, herstel, host, cluster]
wp: [B1-K2-W1, B1-K2-W2, B1-K3-W2]
status: general
source: Proxmox VE-documentatie | https://pve.proxmox.com/pve-docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

VM-back-ups met vzdump bewaren de gasten, niet de host. Gaat de systeemschijf van een Proxmox-host stuk, dan ben je ook de opslagdefinities, gebruikers, firewallregels en netwerkinstellingen kwijt. Die staan grotendeels in `/etc/pve`.

## Hoe pmxcfs werkt

`/etc/pve` is geen gewone map. Het is het Proxmox Cluster File System (pmxcfs), een database-gedreven bestandssysteem dat via FUSE wordt aangeboden. De gegevens staan in een SQLite-bestand, `/var/lib/pve-cluster/config.db`, en worden in een cluster via Corosync naar alle nodes gerepliceerd. Zonder quorum is `/etc/pve` alleen-lezen. De map bevat onder meer:

| Pad in /etc/pve | Inhoud |
| --- | --- |
| `storage.cfg` | Storage-definities |
| `user.cfg` | Gebruikers, groepen en rechten |
| `nodes/<node>/qemu-server/` | VM-configuraties |
| `firewall/` | Firewallregels |
| `priv/` | Geheimen en sleutels, gevoelig |

## Wat je bewaart

```bash
tar czf /root/pve-config-$(hostname)-$(date +%F).tar.gz /etc/pve
cp /etc/network/interfaces /etc/hosts /etc/hostname /etc/fstab /root/
```

Bewaar ook `/etc/corosync/`, `/etc/vzdump.conf` en `/etc/ssh/` als je die hebt aangepast. Zet het archief op een andere machine of in een kluis, want `priv/` bevat geheimen. Een consistente kopie van de database maak je met `sqlite3 /var/lib/pve-cluster/config.db ".backup /root/config.db.bak"` als `sqlite3` is geïnstalleerd.

Proxmox Backup Server kan de host ook als bestandsback-up opnemen met `proxmox-backup-client`.

## Herstellen

Een losse host (geen cluster): installeer dezelfde Proxmox-versie met dezelfde hostnaam, maak de opslag opnieuw aan en zet daarna de database terug.

Waarschuwing: dit overschrijft de huidige configuratie van de host.

```bash
systemctl stop pve-cluster
cp /root/config.db.bak /var/lib/pve-cluster/config.db
systemctl start pve-cluster
```

Een node in een cluster herstel je niet met een oude database, want die verschilt van de rest. Installeer de node opnieuw, verwijder hem eerst uit het cluster en voeg hem opnieuw toe.

## Controle achteraf

1. `ls /etc/pve` toont de verwachte bestanden en `pvesm status` de storages.
2. De VM-configuraties staan onder `/etc/pve/nodes/<node>/qemu-server/` en de VM's verschijnen in de webinterface.
3. Het archief staat buiten de host en een testherstel op een testmachine is gelukt.

---
id: virt-proxmox-webinterface-verkennen
title: De Proxmox VE-webinterface verkennen: datacenter-, node-, VM- en storageweergaven
category: virtualisatie
subcategory: Proxmox VE
description: Rondleiding door de beheeromgeving met de belangrijkste menu's voor beginners.
kind: reference
platform: Proxmox VE 8
difficulty: beginner
tech: [Proxmox VE]
tags: [proxmox, webinterface, datacenter, node, vm, storage, navigatie, beginner]
wp: [B1-K1-W1, B1-K1-W3]
status: general
source: Proxmox VE-documentatie | https://pve.proxmox.com/pve-docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De webinterface van Proxmox VE bereik je via `https://<host>:8006`. Voor een beginner is het vooral zaak te weten welk niveau je geselecteerd hebt, want het menu links in het scherm verandert per niveau.

## Opbouw van het scherm

| Gebied | Functie |
| --- | --- |
| Links: boomstructuur | Datacenter, nodes, VM's, containers en storages |
| Midden: tabbladen | De menu-items van het geselecteerde onderdeel |
| Rechtsboven | Knoppen voor het aanmaken van VM's en containers, en het gebruikersmenu |
| Onderin | Taken en clusterlogboek, met de voortgang van acties |

Met de selector boven de boom wissel je tussen Server View, Folder View en Pool View.

## Datacenter

Hier staan zaken die voor het hele cluster of de hele installatie gelden: Summary, Cluster, Options, Storage, Backup, Replication, Permissions, HA, ACME, Firewall en Support. Gebruikers, rollen en storage-definities beheer je hier.

## Node

Een node is één Proxmox-server. De belangrijkste tabs zijn Summary (gebruik en uptime), Shell (opdrachtregel in de browser), System (Network, Certificates, DNS, Time, Syslog), Updates, Disks en Task History. Hier maak je bijvoorbeeld bridges aan en installeer je updates.

## VM of container

Een VM heeft onder meer Summary, Console, Hardware, Options, Backup, Snapshots, Firewall en Permissions. In Hardware voeg je schijven en netwerkkaarten toe. Snapshots en back-ups start je hier, en met Console zie je het scherm van de gast.

## Storage

Een storage heeft Summary, Content en Permissions. Onder Content staan ISO-bestanden, templates, back-ups en schijven. Welke inhoudstypen zichtbaar zijn, stel je in bij de storage-definitie onder Datacenter.

## Eerste rondgang

1. Meld aan met `root` en realm Linux PAM.
2. Bekijk Datacenter, Storage en noteer de beschikbare opslag.
3. Open de node en kijk onder Updates of er bijgewerkt moet worden.
4. Open een bestaande VM en bekijk Hardware en Options.

## Controle achteraf

1. Je vindt zonder zoeken waar je een ISO uploadt (storage, Content), waar je een back-up start (VM, Backup) en waar de netwerkinstellingen staan (node, System, Network).
2. Je weet op welk niveau een tab hoort: cluster, node of gast.
3. Voortgang van acties zie je onderin onder Tasks.
