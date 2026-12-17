---
id: virt-esxi-host-client-eerste-vm
title: Een eerste VM aanmaken op een standalone ESXi-host met de Host Client
category: virtualisatie
subcategory: VMware vSphere
description: Stap voor stap een VM aanmaken, een ISO koppelen en het besturingssysteem installeren zonder vCenter.
kind: procedure
platform: VMware ESXi 7 en 8
difficulty: beginner
tech: [VMware ESXi, ESXi Host Client]
tags: [esxi, host-client, vm-aanmaken, iso, datastore, vmware-tools]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: Broadcom VMware vSphere-documentatie | https://docs.vmware.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een losse ESXi-host heeft geen vCenter nodig om VM's te draaien. Met de webinterface van de host, de Host Client, maak je binnen een paar minuten een eerste VM en installeer je het besturingssysteem vanaf een ISO-bestand.

## Voorbereiding

| Onderdeel | Eis |
| --- | --- |
| Toegang | Browser naar `https://<host-ip>/ui`, aanmelden als `root` |
| Datastore | Minimaal één datastore met vrije ruimte voor schijf en ISO |
| ISO-bestand | Installatiemedia van het gewenste besturingssysteem |

## Stappen

1. Ga naar Storage, kies de datastore en open Datastore browser. Maak desgewenst een map `iso` en kies Upload om het ISO-bestand te plaatsen.
2. Ga naar Virtual Machines en kies Create / Register VM.
3. Kies Create a new virtual machine en geef een naam.
4. Kies bij Guest OS family en Guest OS version de juiste combinatie. Deze keuze bepaalt de standaardinstellingen en de virtuele hardware.
5. Kies de datastore waarop de VM-bestanden komen.
6. Pas bij Customize settings aan:
   - CPU en Memory naar de behoefte van het gastsysteem.
   - Hard disk 1: grootte en bij voorkeur Thin provisioned als ruimte schaars is.
   - Network Adapter 1: kies de gewenste poortgroep, standaard `VM Network`.
   - CD/DVD Drive 1: kies Datastore ISO file, selecteer het geüploade bestand en zet Connect aan.
7. Controleer het overzicht en kies Finish.
8. Open de VM, kies Power on en open de console. Doorloop de installatie van het besturingssysteem.

## Na de installatie

Installeer VMware Tools (of `open-vm-tools` op Linux) in de gast. Daarmee verbeteren de netwerk- en schijfdrivers en kan de host het IP-adres en afsluiten netjes uitlezen. Koppel daarna de ISO los, zodat de VM niet opnieuw van het installatiemedium start.

```bash
# Op de ESXi-host (SSH): VM's en hun status bekijken
vim-cmd vmsvc/getallvms
vim-cmd vmsvc/power.getstate <vmid>
```

## Controle achteraf

- De VM staat in Virtual Machines met status Normal en Powered on.
- In de VM-details meldt VMware Tools de status Running en toont de host het IP-adres.
- De CD/DVD-drive staat op Disconnected of Client Device.
- Een ping naar de VM vanaf een ander systeem lukt.

---
id: virt-hyperv-configuratieversie-upgraden
title: Hyper-V VM-configuratieversie bekijken en upgraden met Update-VMVersion
category: virtualisatie
subcategory: Hyper-V
description: Wat de configuratieversie bepaalt, welke functies ervan afhangen en waarom upgraden niet terug te draaien is.
kind: command
platform: Windows Server 2016 en nieuwer, Windows 10 en 11
difficulty: gemiddeld
tech: [Hyper-V, PowerShell]
tags: [hyper-v, configuratieversie, update-vmversion, get-vm, checkpoint, migratie]
wp: [B1-K1-W2, B1-K2-W2]
status: general
source: Microsoft Learn Hyper-V | https://learn.microsoft.com/windows-server/virtualization/hyper-v/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Elke Hyper-V VM heeft een configuratieversie. Die bepaalt welke virtuele hardware en functies de VM mag gebruiken en op welke hosts hij kan draaien. Na een hostupgrade blijft de versie van bestaande VM's gelijk, zodat je terug kunt naar een oudere host.

## Versie bekijken

```powershell
# Huidige versie van alle VM's
Get-VM | Format-Table Name, State, Version

# Hoogste versie die deze host ondersteunt
Get-VMHostSupportedVersion | Format-Table Name, Version, IsDefault
```

Globaal horen versie 8.0 bij Windows Server 2016, 9.0 bij Windows Server 2019 en 10.0 bij Windows Server 2022. Controleer op je eigen host altijd de uitvoer van `Get-VMHostSupportedVersion`.

## Wat de versie bepaalt

| Aspect | Gevolg |
| --- | --- |
| Hostcompatibiliteit | Een VM met een hogere versie start niet op een oudere host |
| Nieuwe functies | Functies van een nieuwere Hyper-V-versie werken pas na upgrade |
| Export en import | Alleen naar hosts die die versie ondersteunen |

## Upgraden

De VM moet uitgeschakeld zijn. De upgrade is niet terug te draaien: er bestaat geen downgrade-commando.

```powershell
Stop-VM -Name "app01"
Update-VMVersion -Name "app01"
Start-VM -Name "app01"
```

Wil je alle VM's op de host upgraden, filter dan eerst op de versie en laat PowerShell om bevestiging vragen:

```powershell
Get-VM | Where-Object { [version]$_.Version -lt [version]'10.0' } | Update-VMVersion -Confirm
```

## Waarschuwing

Upgrade pas als alle hosts in het cluster en alle back-uptools de nieuwe versie ondersteunen. Maak vooraf een export of back-up van de VM. Een eerder gemaakte export is de enige weg terug naar de oude versie.

## Controle achteraf

- `Get-VM -Name app01 | Format-List Name, Version` toont de nieuwe versie.
- De VM start zonder foutmelding in Hyper-V Manager.
- Live migration naar een andere host in het cluster werkt nog.

---
id: virt-hyperv-processorcompatibiliteit
title: Processorcompatibiliteitsmodus in Hyper-V voor live migration tussen verschillende CPU's
category: virtualisatie
subcategory: Hyper-V
description: Wanneer je deze modus inschakelt, wat hij afschermt en welke prestatie-impact dat heeft.
kind: procedure
platform: Windows Server 2016 en nieuwer
difficulty: gemiddeld
tech: [Hyper-V, PowerShell, Live Migration]
tags: [hyper-v, processorcompatibiliteit, live-migration, cpu-generatie, set-vmprocessor]
wp: [B1-K2-W1, B1-K2-W2]
status: general
source: Microsoft Learn Hyper-V | https://learn.microsoft.com/windows-server/virtualization/hyper-v/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een VM ontdekt bij het starten welke processorfuncties de host biedt (bijvoorbeeld AVX). Verhuist de VM later live naar een host met een oudere CPU-generatie, dan kan een programma een instructie gebruiken die daar ontbreekt. Processorcompatibiliteit verbergt de nieuwste functies, zodat live migration veilig blijft.

## Wanneer gebruiken

| Situatie | Advies |
| --- | --- |
| Cluster met gelijke CPU's | Niet nodig |
| Cluster met gemengde generaties van dezelfde fabrikant | Inschakelen |
| Migratie tussen Intel en AMD | Niet mogelijk met live migration |
| VM met geneste virtualisatie | Niet te combineren met deze modus |

## Inschakelen

De VM moet uitgeschakeld zijn.

```powershell
Stop-VM -Name "app01"
Set-VMProcessor -VMName "app01" -CompatibilityForMigrationEnabled $true
Start-VM -Name "app01"
```

Via Hyper-V Manager: VM-instellingen, Processor, Compatibility, vink Migrate to a physical computer with a different processor version aan.

## Controleren

```powershell
Get-VMProcessor -VMName "app01" | Format-List Count, CompatibilityForMigrationEnabled
```

## Prestatie-impact

De modus beperkt de zichtbare instructiesets tot een gemeenschappelijke basis. Programma's die nieuwere instructies gebruiken (versleuteling, vectorberekeningen, databases) kunnen daardoor langzamer draaien, omdat ze op een terugvalroute uitwijken. Voor gewone bestands- of webservers is het verschil meestal klein. Meet bij zware workloads voor en na.

## Alternatief

Zet in een cluster alle hosts op dezelfde CPU-generatie. Dan hoef je de modus niet te gebruiken en houd je de volle prestaties.

## Controle achteraf

- `CompatibilityForMigrationEnabled` staat op `True`.
- `Move-VM` of een live migration naar de oudere host slaagt zonder fout.
- De toepassing in de VM draait na de verhuizing zonder instructiefouten.

---
id: virt-hyperv-default-switch-windows
title: De Default Switch van Hyper-V op Windows 10 en 11: werking en beperkingen
category: virtualisatie
subcategory: Hyper-V
description: Hoe de automatische NAT-switch werkt, waarom het subnet wisselt en wanneer je beter een eigen switch maakt.
kind: concept
platform: Windows 10 en Windows 11 met Hyper-V
difficulty: beginner
tech: [Hyper-V, NAT, PowerShell]
tags: [hyper-v, default-switch, nat, vswitch, subnet, new-netnat]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: Microsoft Learn Hyper-V | https://learn.microsoft.com/windows-server/virtualization/hyper-v/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op Windows 10 en 11 maakt Hyper-V automatisch een switch met de naam Default Switch. VM's krijgen daarmee direct internettoegang zonder dat je iets instelt. Dit artikel legt uit hoe dat werkt en waar het misgaat.

## Werking

| Eigenschap | Gedrag |
| --- | --- |
| Type | Interne switch met NAT en DHCP, beheerd door Windows |
| Adressering | De host geeft VM's een adres uit een privé-subnet |
| Naamomzetting | VM's kunnen de host op naam bereiken |
| Beheer | Je kunt de switch niet verwijderen of hernoemen |
| Beschikbaarheid | Alleen op Windows-clients, niet op Windows Server |

Het subnet kan na een herstart van de host of van de Hyper-V-service veranderen. VM's met een vast IP-adres in het oude subnet verliezen dan hun verbinding.

## Bekijken

```powershell
Get-VMSwitch -Name "Default Switch"
Get-NetIPAddress -InterfaceAlias "vEthernet (Default Switch)" -AddressFamily IPv4
```

## Beperkingen

- Het subnet is niet vast, dus geen betrouwbare vaste adressen of poortdoorsturing.
- Verkeer van buiten naar de VM is niet mogelijk; het is alleen uitgaande NAT.
- Andere computers in het netwerk bereiken de VM niet.
- Sommige VPN-clients verstoren de NAT.

## Eigen switch met vast subnet

```powershell
New-VMSwitch -Name "Intern-NAT" -SwitchType Internal
New-NetIPAddress -IPAddress 192.168.100.1 -PrefixLength 24 -InterfaceAlias "vEthernet (Intern-NAT)"
New-NetNat -Name "Intern-NAT" -InternalIPInterfaceAddressPrefix 192.168.100.0/24
```

Stel in de VM zelf een vast adres in (bijvoorbeeld `192.168.100.10`) met de host `192.168.100.1` als gateway en een DNS-server. Wil je dat de VM direct in het kantoornetwerk zit, maak dan een externe switch met `New-VMSwitch -NetAdapterName`.

## Controle achteraf

- `Get-NetNat` toont de NAT-regel met het gekozen prefix.
- De VM bereikt een extern adres met `ping 1.1.1.1`.
- Na een herstart van de host heeft de VM nog hetzelfde adres.

---
id: virt-hyperv-cpu-reserve-weight-limit
title: Hyper-V processorinstellingen per VM: reserve, limit en relative weight
category: virtualisatie
subcategory: Hyper-V
description: Hoe je CPU-capaciteit tussen VM's verdeelt en garandeert met de resource control-instellingen.
kind: reference
platform: Windows Server 2016 en nieuwer
difficulty: gemiddeld
tech: [Hyper-V, PowerShell]
tags: [hyper-v, cpu, reserve, limit, relative-weight, set-vmprocessor]
wp: [B1-K2-W1, B1-K3-W1]
status: general
source: Microsoft Learn Hyper-V | https://learn.microsoft.com/windows-server/virtualization/hyper-v/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Als meerdere VM's tegelijk veel processortijd vragen, verdeelt Hyper-V die tijd. Met drie instellingen per VM stuur je die verdeling: een garantie (reserve), een plafond (limit) en een voorkeursverhouding (relative weight).

## De drie instellingen

| Instelling | PowerShell-parameter | Standaard | Bereik | Betekenis |
| --- | --- | --- | --- | --- |
| Virtual machine reserve | `-Reserve` | 0 | 0-100 | Percentage van de capaciteit van de toegewezen vCPU's dat gegarandeerd is |
| Virtual machine limit | `-Maximum` | 100 | 0-100 | Percentage dat de VM hoogstens mag gebruiken |
| Relative weight | `-RelativeWeight` | 100 | 1-10000 | Verhouding bij concurrentie om CPU-tijd |

Het gewicht werkt alleen als de host zwaar belast is. Bij vrije capaciteit mag een VM tot zijn limit gebruiken, ongeacht het gewicht.

## Instellen en lezen

```powershell
# Database-VM: 25 procent garanderen en dubbel gewicht
Set-VMProcessor -VMName "db01" -Reserve 25 -RelativeWeight 200

# Testmachine begrenzen op 50 procent
Set-VMProcessor -VMName "test01" -Maximum 50

# Controleren
Get-VMProcessor -VMName "db01","test01" | Format-Table VMName, Count, Reserve, Maximum, RelativeWeight
```

In Hyper-V Manager vind je dezelfde velden onder VM-instellingen, Processor, Resource control. Het scherm toont ook welk percentage van het totale systeem dat is.

## Praktische richtlijnen

- Gebruik een reserve spaarzaam: gereserveerde capaciteit kan niet door andere VM's worden gebruikt en beperkt het aantal VM's dat start.
- Een limit lager dan 100 kan een VM merkbaar vertragen, ook als de host rustig is.
- Geef kritieke VM's een hoger gewicht in plaats van een grote reserve.
- De totale reserve van alle draaiende VM's mag niet boven de hostcapaciteit uitkomen.

## Controle achteraf

- `Get-VMProcessor` toont de ingestelde waarden.
- In Prestatiemeter laat de teller Hyper-V Hypervisor Virtual Processor, % Total Run Time zien dat de limit werkt.
- Een belastingtest op meerdere VM's geeft de verwachte verdeling.

---
id: virt-hyperv-remote-beheer-werkgroep
title: Hyper-V op afstand beheren vanuit Windows 11, ook buiten een domein
category: virtualisatie
subcategory: Hyper-V
description: Hyper-V Manager en PowerShell remoting instellen met TrustedHosts, CredSSP en firewallregels.
kind: procedure
platform: Windows 11 (client) en Windows Server (host) in een werkgroep
difficulty: gevorderd
tech: [Hyper-V, PowerShell Remoting, WinRM, CredSSP]
tags: [hyper-v, remote-beheer, werkgroep, trustedhosts, credssp, winrm, cmdkey]
wp: [B1-K1-W2, B1-K3-W1]
status: general
source: Microsoft Learn Hyper-V | https://learn.microsoft.com/windows-server/virtualization/hyper-v/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zonder Active Directory vertrouwen computers elkaar niet automatisch. Dit artikel richt een Windows 11-werkstation zo in dat je een Hyper-V-host `hv01` kunt beheren met Hyper-V Manager en PowerShell. Gebruik dit alleen in een vertrouwd netwerk.

## Op de Hyper-V-host (beheerder)

```powershell
Enable-PSRemoting -Force
Enable-WSManCredSSP -Role Server -Force
Enable-NetFirewallRule -DisplayGroup "Windows Management Instrumentation (WMI)"
```

Staat het netwerk op Public, dan weigert `Enable-PSRemoting`. Zet het profiel op Private of gebruik `-SkipNetworkProfileCheck`.

## Op het Windows 11-werkstation (beheerder)

```powershell
# Hyper-V-beheerhulpmiddelen installeren
Enable-WindowsOptionalFeature -Online -FeatureName Microsoft-Hyper-V-Management-Clients

# De host vertrouwen en inloggegevens mogen doorsturen
Set-Item WSMan:\localhost\Client\TrustedHosts -Value "hv01"
Enable-WSManCredSSP -Role Client -DelegateComputer "hv01"

# Inloggegevens opslaan voor Hyper-V Manager
cmdkey /add:hv01 /user:hv01\beheerder /pass:<wachtwoord>
```

Stel daarnaast via gpedit.msc het beleid Allow delegating fresh credentials with NTLM-only server authentication in met de waarde `WSMAN/hv01` (Computerconfiguratie, Beheersjablonen, Systeem, Referenties doorgeven). Zet nooit `*` in TrustedHosts: dat vertrouwt elke computer.

## Verbinden

1. Open Hyper-V Manager, kies Connect to Server en vul `hv01` in.
2. Kies Connect as another user als de gebruikersnaam niet overeenkomt.
3. Of gebruik PowerShell:

```powershell
Enter-PSSession -ComputerName hv01 -Credential hv01\beheerder
Get-VM -ComputerName hv01
```

## Beveiliging

TrustedHosts slaat de controle van de identiteit van de server over. Gebruik een sterk, uniek wachtwoord, beperk de firewallregels tot het beheernetwerk en overweeg een domein of WinRM over HTTPS voor productie. Trek CredSSP in na gebruik met `Disable-WSManCredSSP -Role Client`.

## Controle achteraf

- `Test-WSMan hv01` geeft een antwoord.
- `Get-VM -ComputerName hv01` toont de VM's.
- Hyper-V Manager toont de host en je kunt een VM starten.

---
id: virt-kvm-virt-manager-beheer
title: KVM-VM's beheren met virt-manager, lokaal en via SSH
category: virtualisatie
subcategory: KVM en libvirt
description: Grafisch VM's aanmaken, consoles openen en externe KVM-hosts toevoegen via een SSH-verbinding.
kind: procedure
platform: Linux (Debian, Ubuntu, Fedora, RHEL) met libvirt
difficulty: beginner
tech: [KVM, libvirt, virt-manager, SSH]
tags: [kvm, libvirt, virt-manager, virt-viewer, ssh, qemu-ssh, console]
wp: [B1-K1-W1, B1-K1-W2]
status: general
source: virt-manager | https://virt-manager.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

virt-manager is de grafische beheertool voor libvirt. Je maakt er VM's mee aan, opent consoles en beheert naast de lokale host ook externe KVM-servers zonder grafische omgeving op die server.

## Installeren op de beheercomputer

```bash
# Debian en Ubuntu
sudo apt install virt-manager

# Fedora en RHEL-familie
sudo dnf install virt-manager
```

Op de KVM-host zelf moet libvirt draaien. De gebruiker moet in de groep `libvirt` zitten (op sommige distributies `libvirtd`):

```bash
sudo usermod -aG libvirt $USER
```

## Een VM aanmaken

1. Start `virt-manager` en kies Create a new virtual machine.
2. Kies Local install media (ISO image or CDROM) en selecteer het ISO-bestand.
3. Stel geheugen en CPU in.
4. Kies opslag: een nieuwe schijfimage in de standaardpool of een eigen pad.
5. Geef de VM een naam en kies het netwerk (standaard NAT via `default`).
6. Vink Customize configuration before install aan als je firmware of schijfbus wilt wijzigen, en kies Finish.

## Een externe host toevoegen via SSH

Zorg eerst voor aanmelden met een SSH-sleutel, zodat er geen wachtwoordprompt in de weg zit.

```bash
ssh-copy-id beheer@kvm01
virt-manager -c qemu+ssh://beheer@kvm01/system
```

Grafisch kan dat ook: File, Add Connection, Hypervisor QEMU/KVM, vink Connect to remote host over SSH aan en vul gebruiker en hostnaam in.

## Console en CLI-tegenhangers

```bash
# Console van één VM openen
virt-viewer --connect qemu+ssh://beheer@kvm01/system webserver01

# Dezelfde verbinding met virsh
virsh -c qemu+ssh://beheer@kvm01/system list --all
```

## Controle achteraf

- `virsh -c qemu+ssh://beheer@kvm01/system list --all` toont de VM's.
- In virt-manager staat de verbinding op Active.
- De nieuwe VM start en de console toont het installatiescherm.

---
id: virt-libvirt-domein-xml-uitleg
title: libvirt-domein-XML lezen en veilig aanpassen met virsh edit
category: virtualisatie
subcategory: KVM en libvirt
description: Opbouw van de XML-definitie van een VM en hoe je wijzigingen valideert en terugdraait.
kind: reference
platform: Linux met libvirt en QEMU/KVM
difficulty: gemiddeld
tech: [libvirt, virsh, KVM, XML]
tags: [libvirt, domein-xml, virsh-edit, virsh-define, dumpxml, validatie, rollback]
wp: [B1-K2-W1, B1-K3-W2]
status: general
source: libvirt | https://libvirt.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

libvirt bewaart elke VM als een XML-bestand, het domein. Wie die XML kan lezen, ziet precies welke hardware de VM heeft en kan instellingen aanpassen die de grafische tools niet tonen.

## Opbouw

| Element | Inhoud |
| --- | --- |
| `<domain type='kvm'>` | Hoofdelement; type geeft de hypervisor |
| `<name>`, `<uuid>` | Naam en unieke id van de VM |
| `<memory>`, `<currentMemory>` | Maximaal en huidig geheugen; standaardeenheid KiB, tenzij `unit` is opgegeven |
| `<vcpu>` | Aantal virtuele processors |
| `<os>` | Machinetype, firmware en opstartvolgorde |
| `<cpu>` | CPU-model en kenmerken |
| `<devices>` | Schijven, netwerkkaarten, grafische weergave, controllers |

Een schijf staat in `<disk>` met `<driver>` (bijvoorbeeld `qcow2`), `<source file=...>` en `<target dev='vda' bus='virtio'/>`.

## Veilig wijzigen

Maak eerst een kopie van de huidige definitie.

```bash
virsh dumpxml webserver01 > webserver01.xml.bak
virsh edit webserver01
```

`virsh edit` opent de XML in de editor uit `$EDITOR` en controleert de inhoud bij het opslaan. Bij een fout biedt hij aan opnieuw te bewerken. De wijziging geldt bij de volgende start van de VM. Een draaiende VM houdt de oude configuratie tot dan. Vergelijk beide met:

```bash
virsh dumpxml --inactive webserver01
virsh dumpxml webserver01
```

## Valideren en terugdraaien

```bash
# Syntax tegen het libvirt-schema controleren
virt-xml-validate webserver01.xml.bak domain

# Terugzetten van de oude definitie
virsh define webserver01.xml.bak
```

Het commando `virsh define` overschrijft de bestaande definitie met dezelfde naam of UUID. Wijzig `uuid` en MAC-adressen nooit zonder reden: dubbele waarden veroorzaken conflicten.

## Controle achteraf

- `virsh edit` meldt dat het domein is bijgewerkt.
- `virsh start webserver01` slaagt zonder foutmelding.
- `virsh dumpxml webserver01` bevat de gewijzigde instelling.
- Een kopie van de oude XML staat veilig buiten de VM.

---
id: virt-libguestfs-virt-customize-sysprep
title: VM-schijven offline aanpassen met libguestfs, virt-customize en virt-sysprep
category: virtualisatie
subcategory: KVM en libvirt
description: Bestanden in een uitgeschakelde VM-schijf bekijken, pakketten installeren en een image generaliseren.
kind: command
platform: Linux met libguestfs
difficulty: gevorderd
tech: [libguestfs, virt-customize, virt-sysprep, QCOW2]
tags: [libguestfs, virt-customize, virt-sysprep, virt-ls, virt-cat, template, image]
wp: [B1-K2-W1, B1-K2-W2]
status: general
source: libguestfs | https://libguestfs.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met libguestfs open je een VM-schijf zonder de VM te starten. Je bekijkt bestanden, installeert pakketten en haalt machinespecifieke gegevens weg om een bruikbaar sjabloon te maken. De VM moet uitgeschakeld zijn, anders raakt de schijf beschadigd.

## Installeren

```bash
# Debian en Ubuntu
sudo apt install libguestfs-tools

# Fedora en RHEL-familie
sudo dnf install guestfs-tools
```

## Bekijken zonder te wijzigen

```bash
virt-ls -a /var/lib/libvirt/images/web01.qcow2 /etc
virt-cat -a /var/lib/libvirt/images/web01.qcow2 /etc/hostname
virt-df -a /var/lib/libvirt/images/web01.qcow2
```

Met `-d web01` gebruik je de libvirt-naam in plaats van het pad.

## Aanpassen met virt-customize

| Optie | Effect |
| --- | --- |
| `--install pakket1,pakket2` | Pakketten installeren |
| `--hostname naam` | Hostnaam instellen |
| `--run-command 'commando'` | Commando in de gast uitvoeren |
| `--ssh-inject gebruiker:file:pad` | Publieke SSH-sleutel toevoegen |
| `--root-password password:<wachtwoord>` | Rootwachtwoord instellen |

```bash
virt-customize -a web01.qcow2 --install htop,curl --hostname web-sjabloon
```

virt-customize werkt vooral met Linux-gasten.

## Generaliseren met virt-sysprep

virt-sysprep verwijdert gegevens die per machine uniek horen te zijn, zoals SSH-hostsleutels, `/etc/machine-id`, logbestanden en shellgeschiedenis. Bekijk eerst wat hij zou doen.

```bash
virt-sysprep --list-operations
virt-sysprep -a web01.qcow2 --dry-run
```

## Waarschuwing: wijzigt de schijf onomkeerbaar

Het volgende commando past de schijf echt aan. Werk op een kopie of maak eerst een back-up.

```bash
cp web01.qcow2 sjabloon.qcow2
virt-sysprep -a sjabloon.qcow2
```

## Controle achteraf

- `virt-cat -a sjabloon.qcow2 /etc/hostname` toont de verwachte naam.
- `virt-ls -a sjabloon.qcow2 /etc/ssh` bevat geen `ssh_host_*`-sleutels meer.
- Een VM op basis van de kopie start en maakt nieuwe hostsleutels aan.

---
id: virt-kvm-virtiofs-gedeelde-map
title: Gedeelde mappen tussen KVM-host en gast met virtiofs
category: virtualisatie
subcategory: KVM en libvirt
description: Een hostmap via virtiofs in Linux- en Windows-gasten mounten, inclusief de vereiste geheugeninstelling.
kind: procedure
platform: Linux-host met libvirt en QEMU, Linux- en Windows-gasten
difficulty: gevorderd
tech: [KVM, libvirt, virtiofs, virtio-win]
tags: [virtiofs, gedeelde-map, memorybacking, libvirt, windows, winfsp]
wp: [B1-K2-W1, B1-K2-W2]
status: general
source: libvirt | https://libvirt.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

virtiofs geeft een gast rechtstreekse toegang tot een map op de host, zonder netwerkshare. Het is snel, maar vraagt een aanpassing in het geheugenmodel van de VM.

## Voorwaarde: gedeeld geheugen

De gast moet geheugen delen met de host. Zonder dit element start de VM niet. Voeg het toe met `virsh edit <vm>`, binnen `<domain>`:

```xml
<memoryBacking>
  <source type='memfd'/>
  <access mode='shared'/>
</memoryBacking>
```

## Map koppelen

Voeg binnen `<devices>` toe:

```xml
<filesystem type='mount' accessmode='passthrough'>
  <driver type='virtiofs'/>
  <source dir='/srv/gedeeld'/>
  <target dir='gedeeld'/>
</filesystem>
```

De waarde bij `target dir` is een naam (de tag), geen pad. Start de VM opnieuw op: dit werkt niet bij een draaiende VM. Controleer ook of de rechten op `/srv/gedeeld` de gewenste toegang toestaan.

## Linux-gast

```bash
sudo mkdir -p /mnt/gedeeld
sudo mount -t virtiofs gedeeld /mnt/gedeeld
```

Blijvend maken via `/etc/fstab`:

```text
gedeeld  /mnt/gedeeld  virtiofs  defaults  0  0
```

De gastkernel moet virtiofs ondersteunen; moderne Linux-kernels doen dat.

## Windows-gast

| Stap | Actie |
| --- | --- |
| 1 | Installeer de virtio-win-drivers en kies het onderdeel VirtIO FS |
| 2 | Installeer WinFsp (https://winfsp.dev/) in de gast |
| 3 | Start de service VirtIO-FS en zet hem op automatisch starten |
| 4 | De share verschijnt als station in Verkenner |

```powershell
Get-Service -DisplayName "*VirtIO*"
```

## Beperkingen

Live migratie van VM's met een virtiofs-map wordt niet in alle libvirt- en QEMU-versies ondersteund. Controleer dat vooraf. Gebruik voor gedeelde schrijftoegang door meerdere gasten liever een netwerkbestandssysteem.

## Controle achteraf

- `virsh dumpxml <vm>` bevat `memoryBacking` en `filesystem`.
- In de Linux-gast toont `mount | grep virtiofs` de koppeling.
- Een bestand in `/srv/gedeeld` op de host is in de gast zichtbaar.
