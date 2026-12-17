---
id: virt-dev-multipass-ubuntu-snelle-vms
title: Snelle Ubuntu-test-VM's op Windows, macOS en Linux starten met Canonical Multipass
category: virtualisatie
subcategory: Dev-VMs
description: Procedure om met Canonical Multipass binnen seconden geïsoleerde Ubuntu-VM's te starten, met cloud-init te configureren en lokaal mappen te delen op Windows, macOS en Linux.
kind: procedure
platform: Windows / macOS / Linux
difficulty: beginner
tech: [Canonical Multipass, Ubuntu, cloud-init]
tags: [multipass, ubuntu, dev-vm, cloud-init, hyper-v, qemu, virtualbox, testomgeving]
wp: [B1-K2-W1, P2-K1-W1]
related: [virt-dev-lima-colima-orbstack-macos, virt-dev-vagrant-libvirt-hyperv-providers, vmware-workstation-vs-hyperv-virtualbox]
status: practice
errorcodes: []
source: Canonical Multipass Documentation | https://multipass.run/docs | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met Canonical Multipass start je op Windows, macOS en Linux via één consistente CLI binnen enkele seconden een schone Ubuntu-VM, zonder handmatig ISO-bestanden te downloaden of installatiewizards te doorlopen. Dit is ideaal voor het testen van Linux-scripts, Ansible-playbooks, Docker-setups of pakketupdates in een wegwerpomgeving.

## Architectuur en kernbegrippen

Multipass fungeert als een lichtgewicht orkestratielaag bovenop de native hypervisor van je besturingssysteem. Het haalt officiële Ubuntu Cloud Images op, bewaart die lokaal in een cache en initialiseert elke instantie met `cloud-init`. Daardoor zijn SSH-sleutels, gebruikers, pakketten en netwerkinstellingen direct bij de eerste start beschikbaar.

| Component / optie | Functie | Platformspecifiek detail |
| --- | --- | --- |
| Hypervisor-driver | Draait de daadwerkelijke VM | Hyper-V of VirtualBox (Windows), QEMU (macOS/Linux), LXD (Linux) |
| Cloud Image cache | Lokale opslag van Ubuntu LTS-images | Automatisch ververst bij `multipass find` en `launch` |
| `cloud-init` YAML | Declaratieve eerste configuratie bij boot | Installeert pakketten, gebruikers en bestanden via `--cloud-init` |
| `mount` / `transfer` | Bestanden delen tussen host en VM | Hostmappen aankoppelen in de VM of losse bestanden kopiëren |
| `primary` instantie | Standaard VM bij `multipass shell` | Wordt automatisch aangemaakt en koppelt je homedirectory |

## Stappenplan

Controleer eerst welke Ubuntu-images beschikbaar zijn en welke instanties momenteel draaien:

```bash safe
multipass find
multipass list
multipass get local.driver
```

Maak een `cloud-init.yaml` bestand aan om de VM direct met basistools te voorzien:

```yaml
#cloud-config
package_update: true
packages:
  - curl
  - git
  - htop
  - net-tools
```

Start een nieuwe Ubuntu 24.04 LTS-instantie met 2 vCPU's, 4 GiB RAM en 20 GiB schijf, koppel een lokale projectmap en open een shell:

```bash change admin
multipass launch 24.04 --name lab-web01 --cpus 2 --memory 4G --disk 20G --cloud-init cloud-init.yaml
multipass mount ./project lab-web01:/home/ubuntu/project
multipass shell lab-web01
```

Ruim een test-VM na afloop volledig op (stoppen, verwijderen en definitief wissen):

```bash change admin
multipass delete lab-web01
multipass purge
```

## Voorbeeld

Uitvoer van `multipass list` en `multipass info lab-web01` na een succesvolle start:

```text output
Name                    State             IPv4             Image
lab-web01               Running           172.24.112.45    Ubuntu 24.04 LTS

Name:           lab-web01
State:          Running
Snapshots:      0
IPv4:           172.24.112.45
Release:        Ubuntu 24.04.1 LTS
Image hash:     a4f2c91b8e03 (Ubuntu 24.04 LTS)
CPU(s):         2
Load:           0.12 0.08 0.02
Disk usage:     1.8GiB out of 19.3GiB
Memory usage:   245.6MiB out of 3.8GiB
Mounts:         C:/Users/beheerder/project => /home/ubuntu/project
```

## Veelvoorkomende fouten

- **Hyper-V niet ingeschakeld op Windows Home**: Op Windows Home ontbreekt Hyper-V. Schakel over naar de VirtualBox-driver via `multipass set local.driver=virtualbox` (na installatie van VirtualBox).
- **VM start maar `cloud-init` is nog bezig**: Direct na `multipass launch` kunnen pakketten nog op de achtergrond worden geïnstalleerd. Controleer de status in de VM met `cloud-init status --wait`.
- **Geen netwerkverbinding door VPN-client op de host**: Zakelijke VPN's met split-tunneling blokkeren soms het Hyper-V Default Switch subnet. Test de bereikbaarheid of schakel tijdelijk over naar een bridged netwerk via `--network`.
- **Schijfruimte raakt vol door verwijderde VM's**: `multipass delete` verplaatst een instantie alleen naar de prullenbak (`Deleted`). Pas na `multipass purge` wordt de virtuele schijf echt vrijgegeven.

## Controle achteraf

- `multipass list` toont de instantie met status `Running` en een geldig IPv4-adres.
- `multipass exec lab-web01 -- cloud-init status` geeft `status: done` terug.
- De gekoppelde map is lees- en schrijfbaar binnen de VM via `multipass exec lab-web01 -- ls -la /home/ubuntu/project`.
---
id: virt-dev-lima-colima-orbstack-macos
title: Linux-VM's en containers efficiënt draaien op macOS (Apple Silicon) met Lima en Colima
category: virtualisatie
subcategory: Dev-VMs
description: Uitleg en configuratie voor het lichtgewicht draaien van Linux-VM's en Docker/Kubernetes-containers op Apple Silicon macOS met Lima en Colima.
kind: procedure
platform: macOS (Apple Silicon)
difficulty: gemiddeld
tech: [Lima, Colima, macOS Virtualization.framework, Docker]
tags: [macos, apple-silicon, lima, colima, containerd, docker, rosetta, vz]
wp: [B1-K2-W1, P2-K1-W2]
related: [virt-dev-multipass-ubuntu-snelle-vms, virt-dev-vagrant-libvirt-hyperv-providers, vmware-workstation-vs-hyperv-virtualbox]
status: practice
errorcodes: []
source: Lima & Colima Documentation | https://lima-vm.io/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op macOS (Apple Silicon M1/M2/M3/M4) draaien Linux-containers niet rechtstreeks op de hostkernel; er is altijd een Linux-VM nodig. Met Lima (*Linux Machines*) en Colima (*Containers in Lima*) draai je snelle, open-source Linux-VM's en container-runtimes zonder commerciële licentiebeperkingen en met laag geheugengebruik.

## Architectuur en kernbegrippen

Lima maakt gebruik van Apple's ingebouwde `Virtualization.framework` (`vz`) in plaats van het zwaardere QEMU, wat zorgt voor snelle opstarttijden en directe `virtiofs`-bestandssysteemkoppelingen. Via Apple Rosetta 2 kan een ARM64 Linux-VM bovendien x86_64 (`amd64`) binaries en container-images vertalen zonder trage volledige CPU-emulatie. Colima bouwt bovenop Lima een kant-en-klare Docker- of containerd-socket die automatisch als Docker CLI-context wordt geregistreerd.

| Tool / driver | Rol op macOS | Sterk punt |
| --- | --- | --- |
| Lima (`limactl`) | Algemene Linux-VM manager via YAML-templates | Volledige controle over Linux-distro, mounts en port-forwarding |
| Colima (`colima`) | Container-runtime (Docker / containerd / Kubernetes) op Lima | Eén commando voor lokale `docker`-socket en optioneel k3s |
| `vz` (`Virtualization.framework`) | Native macOS hypervisor-backend | Hoge I/O-snelheid, laag stroomverbruik, Rosetta-ondersteuning |
| `virtiofs` | Gedeeld bestandssysteem tussen macOS en Linux-VM | Veel sneller dan SSHFS/9p bij projecten met duizenden bestanden |
| Rosetta (`--vz-rosetta`) | Transparante x86_64-naar-ARM64 vertaling in Linux | Laat `linux/amd64` Docker-images vlot draaien op Apple Silicon |

## Configuratie en commando's

Installeer Lima, Colima en de Docker CLI via Homebrew (zonder Docker Desktop):

```bash change admin
brew install lima colima docker docker-compose
```

Start een Colima-instantie met Apple's `vz`-driver, `virtiofs`, Rosetta-ondersteuning, 4 CPU's en 6 GiB RAM:

```bash change admin
colima start --cpu 4 --memory 6 --disk 60 --vm-type vz --mount-type virtiofs --vz-rosetta
```

Voor een algemene Linux-test-VM met Lima (bijvoorbeeld Ubuntu met containerd) kun je direct een sjabloon starten en een shell openen:

```bash change admin
limactl start --name=dev-linux template://ubuntu-lts
limactl shell dev-linux
```

Controleer de draaiende instanties, de actieve Docker-context en het resourcegebruik:

```bash safe
colima status
docker context ls
limactl list
```

## Voorbeeld

Uitvoer van `colima status` en `limactl list` op een Apple Silicon Mac:

```text output
INFO[0000] colima is running using macOS Virtualization.Framework
INFO[0000] arch: aarch64
INFO[0000] runtime: docker
INFO[0000] mountType: virtiofs
INFO[0000] socket: unix:///Users/beheerder/.colima/default/docker.sock

NAME         STATUS     SSH                VMTYPE    ARCH       CPUS    MEMORY    DISK      DIR
colima       Running    127.0.0.1:51422    vz        aarch64    4       6GiB      60GiB     ~/.colima/_lima/colima
dev-linux    Running    127.0.0.1:52104    vz        aarch64    4       4GiB      100GiB    ~/.lima/dev-linux
```

## Veelvoorkomende fouten

- **Docker CLI verbindt niet met de Colima-socket**: Controleer met `docker context ls` of `colima` actief is. Schakel handmatig om met `docker context use colima`.
- **Trage builds bij grote codebases**: Als `--mount-type sshfs` (de oude standaard) wordt gebruikt, worden bestandssysteemoperaties traag. Herstart Colima met `--vm-type vz --mount-type virtiofs`.
- **`exec format error` bij x86_64-containers**: Rosetta is niet ingeschakeld of nog niet geïnstalleerd op macOS. Voer eenmalig `softwareupdate --install-rosetta` uit en start Colima met `--vz-rosetta`.
- **Disk-image groeit maar krimpt niet automatisch**: Verwijder ongebruikte images regelmatig in de VM met `docker system prune -a` om te voorkomen dat de virtuele schijf van 60 GiB volloopt.

## Controle achteraf

- `colima status` toont `running using macOS Virtualization.Framework` en `mountType: virtiofs`.
- `docker run --rm --platform linux/amd64 alpine uname -m` geeft `x86_64` terug, waarmee Rosetta-vertaling is bevestigd.
- `limactl list` toont gezonde `Running` statussen zonder foutmeldingen in `~/.colima/_lima/colima/ha.stderr.log`.
---
id: virt-dev-windows-sandbox-wsb-config
title: Windows Sandbox declaratief configureren met .wsb-bestanden voor veilig testen van onbekende software
category: virtualisatie
subcategory: Dev-VMs
description: Stappenplan om Windows Sandbox via XML-configuratiebestanden (.wsb) reproduceerbaar en veilig in te richten voor het analyseren van onbekende installers of scripts.
kind: procedure
platform: Windows 11 / Windows Sandbox
difficulty: beginner
tech: [Windows Sandbox, Hyper-V, PowerShell]
tags: [windows-sandbox, wsb, hyper-v, isolatie, malware-analyse, software-testen, security, wegwerp-vm]
wp: [B1-K2-W2, P2-K2-W1]
related: [virt-lab-snapshot-tree-herhaalbare-testen, vmware-workstation-vs-hyperv-virtualbox, virt-dev-multipass-ubuntu-snelle-vms]
status: practice
errorcodes: []
source: Microsoft Learn Windows Sandbox Configuration | https://learn.microsoft.com/en-us/windows/security/application-security/application-isolation/windows-sandbox/windows-sandbox-configure-using-wsb-file | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Windows Sandbox start binnen enkele seconden een lichtgewicht, geïsoleerde Windows-omgeving op basis van het host-OS. Zodra je het venster sluit, wordt de volledige status weggegooid. Door `.wsb`-configuratiebestanden te gebruiken, leg je vooraf vast of netwerktoegang, klembord, gedeelde mappen en opstartscripts zijn toegestaan, zodat elke testsessie exact hetzelfde veiligheidsprofiel heeft.

## Architectuur en kernbegrippen

Windows Sandbox gebruikt een geïntegreerde Hyper-V-micro-VM (*container-achtige isolatie*) met dynamisch gedeeld geheugen en een read-only referentie naar de systeembestanden van de Windows-host. Hierdoor is geen apart Windows-image of licentie nodig. Met een `.wsb`-bestand (XML-formaat) overschrijf je de standaardinstellingen.

| XML-element in `.wsb` | Mogelijke waarden | Beveiligingsimpact |
| --- | --- | --- |
| `<Networking>` | `Enable` / `Disable` | Schakelt virtuele NIC volledig uit voor offline analyse van verdachte bestanden |
| `<MappedFolders>` | Hostpad, Sandboxpad, `<ReadOnly>` | Zet `<ReadOnly>true</ReadOnly>` zodat malware in de sandbox de hostmap niet kan versleutelen |
| `<ClipboardRedirection>` | `Default` / `Disable` | Voorkomt dat onbedoeld gevoelige gegevens of scripts via kopiëren/plakken lekken |
| `<vGPU>` | `Enable` / `Disable` | Schakel uit (`Disable`) voor maximaal verkleind aanvalsoppervlak op GPU-drivers |
| `<LogonCommand>` | `<Command>` | Start automatisch een PowerShell-script of installatie bij het openen van de sandbox |
| `<MemoryInMB>` | Geheel getal (bijv. `4096`) | Beperkt of vergroot het toegewezen geheugen voor zwaardere installers |

## Configuratie en commando's

Controleer eerst of virtualisatie in de BIOS/UEFI actief is en schakel de Windows Sandbox-functie in (vereist Windows 10/11 Pro, Enterprise of Education):

```powershell safe
Get-WindowsOptionalFeature -Online -FeatureName Containers-DisposableClientVM
```

Schakel Windows Sandbox in als de status `Disabled` is (herstart vereist):

```powershell change admin
Enable-WindowsOptionalFeature -Online -FeatureName Containers-DisposableClientVM -All
```

Maak een gehard `.wsb`-bestand aan (bijvoorbeeld `C:\Labs\Sandbox\offline-analyse.wsb`) met netwerk en klembord uitgeschakeld en een alleen-lezen testmap:

```xml
<Configuration>
  <VGpu>Disable</VGpu>
  <Networking>Disable</Networking>
  <AudioInput>Disable</AudioInput>
  <VideoInput>Disable</VideoInput>
  <ProtectedClient>Enable</ProtectedClient>
  <PrinterRedirection>Disable</PrinterRedirection>
  <ClipboardRedirection>Disable</ClipboardRedirection>
  <MemoryInMB>4096</MemoryInMB>
  <MappedFolders>
    <MappedFolder>
      <HostFolder>C:\Labs\Sandbox\Samples</HostFolder>
      <SandboxFolder>C:\Users\WDAGUtilityAccount\Desktop\Samples</SandboxFolder>
      <ReadOnly>true</ReadOnly>
    </MappedFolder>
  </MappedFolders>
  <LogonCommand>
    <Command>powershell.exe -NoExit -Command "Get-ChildItem C:\Users\WDAGUtilityAccount\Desktop\Samples"</Command>
  </LogonCommand>
</Configuration>
```

Start de geconfigureerde sandbox vanaf PowerShell:

```powershell change admin
Start-Process "C:\Labs\Sandbox\offline-analyse.wsb"
```

## Voorbeeld

Uitvoer van `Get-WindowsOptionalFeature` en controle van de sandbox-isolatie via het logon-script:

```text output
FeatureName      : Containers-DisposableClientVM
DisplayName      : Windows Sandbox
Description      : Enable the dependencies required to run Windows Sandbox scenarios
RestartRequired  : Possible
State            : Enabled

    Directory: C:\Users\WDAGUtilityAccount\Desktop\Samples

Mode                 LastWriteTime         Length Name
----                 -------------         ------ ----
-a----        10-12-2026     14:20        4512768 test-installer.msi
```

## Veelvoorkomende fouten

- **Foutmelding over ontbrekende map bij opstarten**: De `<HostFolder>` moet al bestaan op de host voordat je het `.wsb`-bestand opent; anders weigert Windows Sandbox te starten.
- **Schrijfrechten op gekoppelde map laten staan**: Als `<ReadOnly>false</ReadOnly>` staat ingesteld bij het testen van onbekende software, kan ransomware of een kapot script bestanden op de host direct aanpassen of verwijderen.
- **Verkeerde gebruikersnaam in `<SandboxFolder>`**: Binnen Windows Sandbox heet het standaardaccount altijd `WDAGUtilityAccount`. Een pad met je eigen host-gebruikersnaam bestaat niet in de sandbox.
- **Windows Sandbox niet beschikbaar op Windows Home**: De functie `Containers-DisposableClientVM` is uitsluitend beschikbaar op Windows Pro, Enterprise en Education.

## Controle achteraf

- Binnen de geopende sandbox geeft `Test-Connection 1.1.1.1` een foutmelding wanneer `<Networking>Disable</Networking>` actief is.
- Een poging om een bestand aan te maken in `C:\Users\WDAGUtilityAccount\Desktop\Samples` mislukt met *Access Denied* door `<ReadOnly>true</ReadOnly>`.
- Na het sluiten van het sandbox-venster zijn alle gemaakte bestanden en registerwijzigingen volledig verdwenen.
---
id: virt-dev-vagrant-libvirt-hyperv-providers
title: Lokale multi-VM infrastructuurlabs met Vagrant, snapshots en Ansible-provisioning
category: virtualisatie
subcategory: Dev-VMs
description: Declaratieve opzet van herhaalbare multi-VM testlabs met een Vagrantfile, providerkeuze (libvirt of Hyper-V), snapshots en geautomatiseerde Ansible-provisioning.
kind: procedure
platform: Linux / Windows (Vagrant)
difficulty: gemiddeld
tech: [Vagrant, Ansible, libvirt, Hyper-V]
tags: [vagrant, vagrantfile, libvirt, hyper-v, ansible, multi-vm, infrastructure-as-code, snapshots]
wp: [B1-K2-W1, P2-K1-W1]
related: [virt-dev-multipass-ubuntu-snelle-vms, virt-lab-snapshot-tree-herhaalbare-testen, virtualbox-vboxmanage-basis]
status: practice
errorcodes: []
source: HashiCorp Vagrant Documentation | https://developer.hashicorp.com/vagrant/docs | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer je een netwerk- of serveropstelling met meerdere VM's (zoals een loadbalancer en twee webservers) herhaaldelijk wilt opbouwen en afbreken, is handmatig klikken foutgevoelig. Met Vagrant beschrijf je de volledige multi-VM topologie, netwerken en Ansible-provisioning in één `Vagrantfile`, zodat het hele lab met één commando reproduceerbaar is.

## Architectuur en kernbegrippen

Vagrant scheidt de definitie van de omgeving (`Vagrantfile`) van de onderliggende virtualisatielaag (*provider*) en de configuratietool (*provisioner*). Op Linux is `vagrant-libvirt` (KVM/QEMU) de snelste native provider; op Windows kun je kiezen voor `hyperv` of `virtualbox`.

| Begrip | Rol binnen Vagrant | Praktijkvoorbeeld |
| --- | --- | --- |
| `Box` | Herbruikbaar basis-image voor een specifieke provider | `generic/ubuntu2404` of `bento/ubuntu-24.04` |
| `Provider` | Hypervisor die de VM's daadwerkelijk draait | `libvirt` (Linux KVM), `hyperv` (Windows), `virtualbox` |
| `Provisioner` | Configureert het OS en applicaties na de eerste boot | `ansible`, `ansible_local`, `shell` |
| `private_network` | Intern labnetwerk tussen de VM's onderling | Statische IP's zoals `192.168.56.10` en `192.168.56.11` |
| `vagrant snapshot` | Vastleggen en terugzetten van VM-statussen | Snel terugkeren naar een schone basis voor herhaalde tests |

## Configuratie en commando's

Maak een `Vagrantfile` aan voor een 2-node lab (één proxy en één webserver) met automatische Ansible-provisioning en provider-specifieke instellingen voor `libvirt`:

```ruby
Vagrant.configure("2") do |config|
  config.vm.box = "generic/ubuntu2404"

  config.vm.provider :libvirt do |lv|
    lv.memory = 2048
    lv.cpus = 2
  end

  config.vm.define "proxy01" do |proxy|
    proxy.vm.hostname = "proxy01.lab.local"
    proxy.vm.network "private_network", ip: "192.168.56.10"
  end

  config.vm.define "web01" do |web|
    web.vm.hostname = "web01.lab.local"
    web.vm.network "private_network", ip: "192.168.56.11"
    web.vm.provision "ansible" do |ansible|
      ansible.playbook = "playbooks/webserver.yml"
    end
  end
end
```

Start het multi-VM lab, sla een schone basissnapshot op en herstel indien nodig:

```bash change admin
vagrant up --provider=libvirt
vagrant snapshot save web01 schone-basis
vagrant provision web01
vagrant snapshot restore web01 schone-basis
```

Controleer de status en open een SSH-sessie zonder zelf IP's of sleutels op te zoeken:

```bash safe
vagrant status
vagrant snapshot list
vagrant ssh web01
```

## Voorbeeld

Uitvoer van `vagrant status` en `vagrant snapshot list` in een werkend multi-VM lab:

```text output
Current machine states:

proxy01                   running (libvirt)
web01                     running (libvirt)

This environment represents multiple VMs. The VMs are all listed
above with their current state. For more information about a specific
VM, run `vagrant status NAME`.

==> proxy01:
==> web01:
schone-basis
```

## Veelvoorkomende fouten

- **Provider en box komen niet overeen**: Een box die alleen voor `virtualbox` is gebouwd werkt niet op `libvirt` of `hyperv`. Controleer op Vagrant Cloud of de box jouw provider ondersteunt.
- **Statische IP's werken niet met de Hyper-V provider**: Hyper-V ondersteunt in Vagrant geen statische `private_network` IP-toewijzing via het standaard mechanisme; gebruik op Hyper-V een DHCP-switch of stel het statische IP in via een `shell`- of `ansible`-provisioner.
- **Ansible niet aanwezig op een Windows-host**: Gebruik op Windows de provisioner `ansible_local` zodat Ansible binnen de Linux-VM draait, of voer Vagrant uit vanuit WSL2.
- **Vergeten VM's op te ruimen**: `vagrant halt` stopt VM's maar houdt schijfruimte bezet. Gebruik `vagrant destroy -f` als een lab definitief weg mag.

## Controle achteraf

- `vagrant status` toont alle gedefinieerde VM's als `running` onder de gekozen provider.
- Vanaf `proxy01` (`vagrant ssh proxy01`) reageert `ping -c 3 192.168.56.11` zonder pakketverlies.
- `vagrant snapshot list` bevestigt dat de basissnapshot aanwezig is en direct herstelbaar is.
---
id: virt-vdi-citrix-virtual-apps-desktops-architectuur
title: Citrix Virtual Apps and Desktops (CVAD): Delivery Controller, VDA, StoreFront en NetScaler Gateway
category: virtualisatie
subcategory: Desktopvirtualisatie
description: Architectuuroverzicht van Citrix Virtual Apps and Desktops (CVAD) met de rol van Delivery Controller, VDA, StoreFront, NetScaler Gateway en MCS/PVS-provisioning.
kind: concept
platform: Citrix CVAD
difficulty: gevorderd
tech: [Citrix CVAD, NetScaler, PowerShell, Active Directory]
tags: [citrix, cvad, vdi, vda, delivery-controller, storefront, netscaler, hdx, mcs, pvs]
wp: [B1-K2-W1, P2-K1-W1]
related: [virt-vdi-omnissa-horizon-uag-connection-server, virt-vdi-gpu-cad-workloads-vgpu-profielen, vmware-horizon-vdi-concept]
status: practice
errorcodes: []
source: Citrix Virtual Apps and Desktops Product Documentation | https://docs.citrix.com/en-us/citrix-virtual-apps-desktops | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen hoe de kerncomponenten van Citrix Virtual Apps and Desktops (CVAD) samenwerken om virtuele Windows/Linux-desktops en gepubliceerde applicaties veilig aan eindgebruikers aan te bieden. Dit vormt de basis voor ontwerp, beheer en troubleshooting van een enterprise VDI-omgeving.

## Architectuur en kernbegrippen

Een CVAD-omgeving is opgebouwd in lagen: gebruikers loggen in via de Citrix Workspace app op StoreFront (intern) of NetScaler Gateway (extern in de DMZ). De Delivery Controller bemiddelt (*brokert*) de sessie, controleert rechten via Active Directory en wijst een vrije machine met de Virtual Delivery Agent (VDA) toe. Daarna bouwt de client een HDX/ICA-sessie op naar de VDA.

| Component | Laag | Verantwoordelijkheid |
| --- | --- | --- |
| Delivery Controller (DDC) | Control Layer | Sessie-brokering, load balancing, power management en communicatie met de SQL Site Database |
| Virtual Delivery Agent (VDA) | Resource Layer | Draait op de virtuele desktop of RDSH-server; registreert bij DDC en levert de HDX/ICA-sessie |
| StoreFront | Access Layer (intern) | Authenticeert gebruikers, toont beschikbare apps/desktops en genereert het ICA-verbindingsbestand |
| NetScaler Gateway (ADC) | Access Layer (DMZ) | Beveiligde externe toegang (TLS/MFA) en ICA Proxy zonder directe poorten naar interne VDA's |
| Machine Creation Services (MCS) | Provisioning | Klonen van een master-image via hypervisor-snapshots (differencing disks) voor non-persistent of persistent VDI |
| Provisioning Services (PVS) | Provisioning | Streamt één read-only vDisk over het netwerk (PXE/TFTP/UDP) naar honderden identieke VM's |

Een belangrijk onderscheid bij VDA's is **Single-session OS** (Windows 10/11 VDI, één gebruiker per VM) versus **Multi-session OS** (Windows Server RDSH of Windows 11 Enterprise multi-session, tientallen gebruikers op één VM).

## Configuratie en commando's

Op een Delivery Controller gebruik je de Citrix PowerShell-snap-ins om de gezondheid van de site, VDA-registraties en actieve sessies te inspecteren:

```powershell safe
Add-PSSnapin Citrix.*
Get-BrokerSite | Select-Object Name, LicensingServerName, TrustRequestsSentToTheXmlServicePort
Get-BrokerMachine | Select-Object MachineName, RegistrationState, InMaintenanceMode, PowerState, SessionCount
Get-BrokerSession | Select-Object UserName, MachineName, SessionState, Protocol
```

Een VDA in onderhoudsmodus zetten (zodat er geen nieuwe gebruikers op landen) en een vastgelopen machine gecontroleerd herstarten:

```powershell change admin
Set-BrokerMachine -MachineName "LAB\VDI-WIN11-04" -InMaintenanceMode $true
New-BrokerHostingPowerAction -MachineName "LAB\VDI-WIN11-04" -Action Restart
```

## Voorbeeld

Uitvoer van `Get-BrokerMachine` op een Delivery Controller met drie VDI-machines:

```text output
MachineName       RegistrationState InMaintenanceMode PowerState SessionCount
-----------       ----------------- ----------------- ---------- ------------
LAB\VDI-WIN11-01  Registered        False             On                    1
LAB\VDI-WIN11-02  Registered        False             On                    0
LAB\VDI-WIN11-03  Unregistered      False             On                    0
```

## Veelvoorkomende fouten

- **VDA blijft op `Unregistered` staan**: Meestal veroorzaakt door tijdsverschil met Active Directory (Kerberos-fout), geblokkeerde poort TCP 80/443 naar de Delivery Controller of een ontbrekende `ListOfDDCs`-registerwaarde op de VDA.
- **Externe gebruikers zien iconen maar sessies starten niet**: StoreFront kan wel via XML praten met de DDC, maar de Secure Ticket Authority (STA) op NetScaler Gateway komt niet overeen met de STA-configuratie op StoreFront.
- **Master-image niet afgesloten of gegeneraliseerd bij MCS-update**: Wanneer antivirus-ID's of Windows Update-taken niet netjes zijn opgeschoond voor de snapshot, krijgen alle gekloonde VDA's identieke agent-ID's en hoge CPU-pieken (boot storm).
- **Maintenance Mode vergeten uit te schakelen**: Na updates blijven machines onbereikbaar voor gebruikers met de melding dat er geen beschikbare desktops zijn.

## Controle achteraf

- Alle productiemachines in `Get-BrokerMachine` hebben `RegistrationState = Registered` en `InMaintenanceMode = False`.
- `Get-BrokerController` toont alle Delivery Controllers met `State = Active` en recente database-communicatie.
- Een testgebruiker kan zowel intern via StoreFront als extern via NetScaler Gateway een HDX-sessie starten.
---
id: virt-vdi-omnissa-horizon-uag-connection-server
title: Omnissa (voorheen VMware) Horizon architectuur: Connection Server, Unified Access Gateway en Instant Clones
category: virtualisatie
subcategory: Desktopvirtualisatie
description: Architectuur en beheerprincipes van Omnissa Horizon 8 met Connection Server, Unified Access Gateway (UAG), Blast Extreme en Instant Clones.
kind: concept
platform: Omnissa Horizon 8
difficulty: gevorderd
tech: [Omnissa Horizon, VMware vSphere, Unified Access Gateway, PowerShell]
tags: [omnissa, horizon, vdi, uag, connection-server, instant-clones, blast-extreme, vmware]
wp: [B1-K2-W1, P2-K1-W1]
related: [vmware-horizon-vdi-concept, virt-vdi-citrix-virtual-apps-desktops-architectuur, virt-vdi-gpu-cad-workloads-vgpu-profielen]
status: practice
errorcodes: []
source: Omnissa Horizon 8 Architecture Documentation | https://docs.omnissa.com/bundle/Horizon-8-Architecture | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen hoe Omnissa Horizon 8 (voorheen VMware Horizon) virtuele desktops en applicaties schaalbaar en veilig aanbiedt bovenop vSphere. Je leert hoe de Connection Server, Unified Access Gateway (UAG) en Instant Clone-architectuur samenwerken en hoe je de omgeving controleert via PowerCLI/Horizon-commando's.

## Architectuur en kernbegrippen

In Horizon 8 vormt de **Connection Server** het centrale brein: deze authenticeert gebruikers tegen Active Directory, beheert desktop-pools en stuurt vCenter Server aan. Voor externe gebruikers staat in de DMZ de **Unified Access Gateway (UAG)**, een geharde Linux-appliance die authenticatie (zoals SAML/RADIUS MFA) afhandelt en het Blast Extreme- of PCoIP-verkeer veilig proxyt naar de interne desktops.

| Component | Plaatsing | Functie binnen Horizon 8 |
| --- | --- | --- |
| Connection Server | Intern LAN | Brokering, AD-authenticatie, poolbeheer en communicatie met vCenter Server |
| Unified Access Gateway (UAG) | DMZ | Geharde reverse proxy en tunnel voor externe Blast/PCoIP/HTTPS-verbindingen |
| Horizon Agent | In de virtuele desktop / RDSH | Levert Blast Extreme-displayprotocol, USB-redirection, audio en SSO |
| Instant Clone Engine | vSphere + Connection Server | Maakt binnen seconden nieuwe desktops via vmFork vanuit een draaiende Parent VM |
| App Volumes & DEM | Intern LAN | Scheidt applicaties (VMDK-pakketten) en gebruikersprofielen van het basis-OS |

Met **Instant Clones** deelt elke desktop hetzelfde geheugen- en schijfbeeld van een verborgen *Parent VM* (met *Replica* en *Template* op de datastore). Zodra een gebruiker uitlogt, wordt de desktop direct verwijderd en binnen enkele seconden vervangen door een volledig schone kloon.

## Configuratie en commando's

Controleer de verbindingsstatus van een Horizon Connection Server en vCenter-koppeling via PowerCLI en de `VMware.Hv.Helper` module:

```powershell safe
Connect-HVServer -Server "hz-cs01.lab.local"
Get-HVPoolSummary | Select-Object Name, Type, Source, NumMachines, NumSessions
Get-HVMachineSummary -PoolName "WIN11-INSTANT-POOL" | Select-Object Name, BasicState, DnsName, AgentVersion
```

Controleer vanaf een beheerstation de netwerkpoorten die vereist zijn tussen UAG in de DMZ en de interne Connection Server / Horizon Agent (TCP 443 voor XML/HTML Access, TCP 8443 voor Blast Extreme):

```powershell safe
Test-NetConnection -ComputerName "hz-cs01.lab.local" -Port 443
Test-NetConnection -ComputerName "vdi-ic-001.lab.local" -Port 22443
```

Op de Connection Server zelf controleer je de status van de kernservices en ADAM/AD LDS-replicatie tussen meerdere Connection Servers:

```powershell safe
Get-Service -Name "wsbroker", "wsnm", "wstunnel", "ADAM_VMwareVDMDS"
repadmin /showrepl localhost:389
```

## Voorbeeld

Uitvoer van `Get-HVMachineSummary` voor een Instant Clone-pool in Horizon 8:

```text output
Name          BasicState    DnsName                  AgentVersion
----          ----------    -------                  ------------
VDI-IC-001    CONNECTED     vdi-ic-001.lab.local     8.13.0
VDI-IC-002    AVAILABLE     vdi-ic-002.lab.local     8.13.0
VDI-IC-003    AVAILABLE     vdi-ic-003.lab.local     8.13.0
VDI-IC-004    PROVISIONING  vdi-ic-004.lab.local     8.13.0
```

## Veelvoorkomende fouten

- **Black screen na inloggen via UAG**: De Blast External URL op de UAG klopt niet met het externe DNS/certificaat, of UDP/TCP 8443 vanaf de client naar de UAG (of TCP 22443 van UAG naar de desktop) wordt door een firewall geblokkeerd.
- **Instant Clone pool blijft hangen in `Provisioning`**: Vaak veroorzaakt door een volgelopen DHCP-scope, een verlopen wachtwoord van het Instant Clone Domain Admin-account of een ontbrekende snapshot op het Golden Image.
- **Versieverschil tussen Horizon Agent en Connection Server**: Een nieuwere Agent dan Connection Server wordt niet ondersteund; update altijd eerst de Connection Servers, daarna UAG en tot slot de Agents in de Golden Images.
- **Te weinig datastore-ruimte voor Replica en Parent VM's**: Elke nieuwe image-push maakt tijdelijk een nieuwe Replica- en Parent-structuur aan voordat oude Instant Clones zijn uitgelogd.

## Controle achteraf

- In de Horizon Console (en `Get-HVMachineSummary`) staan vrije desktops op `AVAILABLE` zonder `AGENT_UNREACHABLE` of `ERROR`-statussen.
- `repadmin /showrepl localhost:389` meldt 0 replicatiefouten tussen alle Connection Servers.
- Externe sessies via de UAG maken verbinding via Blast Extreme (te verifiëren via de Horizon Performance Tracker in de desktop).
---
id: virt-vdi-gpu-cad-workloads-vgpu-profielen
title: vGPU-profielen (NVIDIA vGPU / AMD MxGPU) dimensioneren voor 3D/CAD-werkplekken in VDI
category: virtualisatie
subcategory: Desktopvirtualisatie
description: Richtlijnen en verificatiecommando's voor het kiezen en dimensioneren van NVIDIA vGPU- en AMD MxGPU-profielen voor 3D-, CAD- en grafische VDI-workloads.
kind: reference
platform: VMware vSphere / Citrix / Horizon
difficulty: gevorderd
tech: [NVIDIA vGPU, AMD MxGPU, VMware vSphere, SR-IOV]
tags: [vgpu, nvidia, amd-mxgpu, cad, 3d-vdi, framebuffer, sr-iov, esxi]
wp: [B1-K2-W1, P2-K1-W2]
related: [virtualisatie-gpu-passthrough-vgpu-concept, virt-vdi-citrix-virtual-apps-desktops-architectuur, virt-vdi-omnissa-horizon-uag-connection-server]
status: practice
errorcodes: []
source: NVIDIA Virtual GPU Software Documentation | https://docs.nvidia.com/vgpu/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Grafische applicaties zoals AutoCAD, Revit, SolidWorks en GIS-software vereisen hardwarematige GPU-versnelling (OpenGL, DirectX, Vulkan of CUDA) die een gewone CPU niet vlot kan emuleren. Door vGPU-profielen juist te dimensioneren voorkom je haperende 3D-viewports, onnodige licentiekosten en ongelijke bezetting van fysieke datacenter-GPU's.

## Architectuur en kernbegrippen

Bij GPU-virtualisatie wordt één fysieke datacenter-GPU (zoals NVIDIA L40S / L4 of AMD Instinct / Radeon PRO met SR-IOV) verdeeld in meerdere virtuele GPU's met elk een gegarandeerd deel van het videogeheugen (*framebuffer*). NVIDIA vGPU gebruikt een hypervisor-driver (*Virtual GPU Manager*) met tijdgestuurde schedulers (`Best Effort`, `Equal Share`, `Fixed Share`), terwijl AMD MxGPU hardwarematige SR-IOV (*Single Root I/O Virtualization*) gebruikt om virtuele functies (VF's) direct aan VM's toe te wijzen.

| Profieltype (NVIDIA voorbeeld) | Framebuffer | Doelgroep / Workload | Typische gebruikers per 48 GB GPU |
| --- | --- | --- | --- |
| `1B` / `2B` (vPC) | 1 - 2 GB | Kenniswerker, Office, browser, Teams/Zoom, 2x Full HD | 24 - 48 gebruikers |
| `2Q` / `4Q` (vWS) | 2 - 4 GB | 2D CAD (AutoCAD), lichte 3D-modellen, dubbele 4K-schermen | 12 - 24 gebruikers |
| `8Q` / `12Q` (vWS) | 8 - 12 GB | Zware 3D CAD/BIM (Revit, SolidWorks, Civil 3D), rendering | 4 - 6 gebruikers |
| `24Q` / `48Q` (vWS) | 24 - 48 GB | Complexe simulaties, fotorealistische rendering, AI-inferentie | 1 - 2 gebruikers |

Belangrijke ontwerpregel bij NVIDIA vGPU: op één fysieke GPU-chip kunnen (op gangbare architecturen) alleen **identieke framebuffer-groottes** tegelijkertijd draaien. Meng daarom geen `2B`- en `8Q`-VM's op dezelfde fysieke GPU; groepeer hosts of gebruik de vSphere-plaatsingsregels (*breadth-first* vs. *depth-first*).

## Configuratie en commando's

Controleer op een ESXi-host of de NVIDIA vGPU Manager (VIB) geladen is, welke fysieke GPU's aanwezig zijn en hoe de framebuffer-profielen verdeeld zijn:

```bash safe
esxcli software vib list | grep -i nvidia
nvidia-smi
nvidia-smi vgpu -q
```

Controleer op de ESXi-host of SR-IOV en passthrough correct zijn geconfigureerd voor GPU-apparaten:

```bash safe
esxcli hardware pci list | grep -i -E "NVIDIA|AMD|Class: Display"
esxcli graphics device list
```

Binnen een Windows VDI-werkplek controleer je het actieve vGPU-profiel, de licentiestatus en het werkelijke framebuffer-gebruik tijdens een CAD-sessie:

```powershell safe
& "C:\Program Files\NVIDIA Corporation\NVSMI\nvidia-smi.exe" --query-gpu=name,memory.total,memory.used,utilization.gpu,utilization.encoder --format=csv
```

## Voorbeeld

Uitvoer van `nvidia-smi` op een ESXi-host met twee actieve `8Q` CAD-VM's op een 48 GB GPU:

```text output
+-----------------------------------------------------------------------------+
| NVIDIA-SMI 550.90.05    Driver Version: 550.90.05                           |
|-------------------------------+----------------------+----------------------+
| GPU  Name        Persistence-M| Bus-Id        Disp.A | Volatile Uncorr. ECC |
| Fan  Temp  Perf  Pwr:Usage/Cap|         Memory-Usage | GPU-Util  Compute M. |
|===============================+======================+======================|
|   0  NVIDIA L40S         On   | 00000000:3B:00.0 Off |                    0 |
| N/A   41C    P0    78W / 350W |  16420MiB / 46068MiB |     28%      Default |
+-------------------------------+----------------------+----------------------+
| Processes:                                                                  |
|  GPU   GI   CI        PID   Type   Process name                  GPU Memory |
|        ID   ID                                                   Usage      |
|=============================================================================|
|    0   N/A  N/A   2145012    M+C   VDI-CAD-01                       8192MiB |
|    0   N/A  N/A   2145890    M+C   VDI-CAD-02                       8192MiB |
+-----------------------------------------------------------------------------+
```

## Veelvoorkomende fouten

- **Geen NVIDIA NLS (License System) actief**: Zonder geldige vGPU-licentie knijpt de driver na korte tijd de framerate terug naar 3 FPS en blokkeert CUDA/3D-functies.
- **Verkeerde framebuffer-dimensionering (te klein profiel)**: Bij 4K-monitoren of zware Revit-modellen raakt een `2Q`-profiel direct vol, waarna de applicatie crasht of terugvalt op trage CPU-rendering.
- **ECC-geheugen en SR-IOV niet afgestemd in BIOS**: Voor moderne datacenter-GPU's moeten `Above 4G Decoding` en `SR-IOV Global Enable` in de server-BIOS aan staan; anders faalt de initialisatie op de hypervisor.
- **Display-protocol encoding vergeten**: Zowel Citrix HDX 3D Pro als Horizon Blast Extreme gebruiken de hardware-encoder (NVENC) op de GPU. Monitor daarom naast `utilization.gpu` altijd ook `utilization.encoder`.

## Controle achteraf

- `nvidia-smi` op de hypervisor toont alle fysieke GPU's zonder ECC-fouten en met actieve vGPU-processen.
- Binnen de CAD-VM meldt `nvidia-smi.exe -q | Select-String "License Status"` dat de vGPU-licentie actief (`Licensed`) is.
- Tijdens een realistische 3D-rotatietest blijft het framebuffer-gebruik onder 85% van het gekozen profiel.
---
id: virt-lab-ad-firewall-router-segmentatie-lab
title: Realistisch multi-VLAN IT-oefenlab (OPNsense + AD + Linux + Kali) bouwen op één virtualisatiehost
category: virtualisatie
subcategory: Infrastructuurlabs
description: Ontwerp en stappenplan om een gesegmenteerd multi-VLAN oefenlab met OPNsense, Active Directory, Linux-servers en een geïsoleerd Kali-subnet op één host te bouwen.
kind: procedure
platform: Proxmox VE / VMware Workstation
difficulty: gemiddeld
tech: [OPNsense, Proxmox VE, Active Directory, VLAN]
tags: [oefenlab, opnsense, vlan, segmentatie, active-directory, kali-linux, firewall, proxmox]
wp: [B1-K2-W2, P2-K1-W1]
related: [ad-lab-studenten-opzetten, vmware-workstation-host-only-lan-segment-isolatie, vmware-workstation-lab-ip-plan-subnetten-berekenen, virt-lab-virtuele-mac-ip-documentatie]
status: practice
errorcodes: []
source: OPNsense Official Documentation | https://docs.opnsense.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een realistisch IT- of security-oefenlab bestaat niet uit één plat netwerk waarin alles direct met elkaar kan praten. Door op één virtualisatiehost (zoals Proxmox VE) een virtuele OPNsense-firewall te plaatsen met meerdere gescheiden VLAN's, oefen je echte netwerksegmentatie, firewallregels, Active Directory-beheer en gecontroleerde pentest-scenario's zonder risico voor je thuis- of bedrijfsnetwerk.

## Architectuur en kernbegrippen

OPNsense krijgt twee virtuele netwerkkaarten: een **WAN-interface** (gekoppeld aan het fysieke netwerk of NAT voor updates) en een **LAN-trunk** op een VLAN-aware virtuele switch (`vmbr1` zonder fysieke uplink). Al het onderlinge verkeer tussen de lab-VLAN's moet door de OPNsense-firewall heen, zodat je per zone exact bepaalt welke poorten open mogen.

| VLAN ID | Zone-naam | Subnet | Gateway (OPNsense) | Doel / VM's |
| --- | --- | --- | --- | --- |
| VLAN 10 | `MGMT` | `10.10.10.0/24` | `10.10.10.1` | OPNsense WebGUI, jumpbox, monitoring |
| VLAN 20 | `SERVERS` | `10.10.20.0/24` | `10.10.20.1` | AD Domain Controller (`DC01`), Linux Web/DB |
| VLAN 30 | `CLIENTS` | `10.10.30.0/24` | `10.10.30.1` | Windows 11 domeinwerkplekken |
| VLAN 40 | `DMZ` | `10.10.40.0/24` | `10.10.40.1` | Reverse proxy / publieke test-webserver |
| VLAN 99 | `ATTACK` | `10.10.99.0/24` | `10.10.99.1` | Kali Linux (standaard geblokkeerd naar MGMT en LAN-host) |

## Configuratie en commando's

Maak op een Proxmox VE-host in `/etc/network/interfaces` een geïsoleerde VLAN-aware bridge (`vmbr1`) aan zonder fysieke NIC, zodat labverkeer nooit per ongeluk het productienetwerk op lekt:

```ini
auto vmbr1
iface vmbr1 inet manual
    bridge-ports none
    bridge-stp off
    bridge-fd 0
    bridge-vlan-aware yes
    bridge-vids 2-4094
```

Laad de netwerkconfiguratie zonder de host te herstarten (met `ifupdown2`):

```bash change admin
ifreload -a
ip -br link show vmbr1
```

Koppel via `qm` de trunk-interface aan OPNsense (VM 100) en plaats de Domain Controller (VM 101) in VLAN 20 en Kali (VM 105) in VLAN 99:

```bash change admin
qm set 100 --net0 virtio,bridge=vmbr0
qm set 100 --net1 virtio,bridge=vmbr1
qm set 101 --net0 virtio,bridge=vmbr1,tag=20
qm set 105 --net0 virtio,bridge=vmbr1,tag=99
```

Controleer de bridge-VLAN-toewijzing op de Proxmox-host:

```bash safe
bridge vlan show
```

Stel vervolgens in OPNsense onder **Interfaces > Other Types > VLAN** de VLAN's `10, 20, 30, 40, 99` in op `vtnet1`, wijs ze toe en maak op VLAN 99 (*ATTACK*) een **Block-regel** richting RFC1918-managementnetwerken en het fysieke thuisnetwerk boven de Allow-regel naar de DMZ/Servers.

## Voorbeeld

Uitvoer van `bridge vlan show` met de actieve VLAN-tags op `vmbr1`:

```text output
port              vlan-id
vmbr1             1 PVID Egress Untagged
tap100i1          1 PVID Egress Untagged
                  2-4094
tap101i0          20 PVID Egress Untagged
tap105i0          99 PVID Egress Untagged
```

## Veelvoorkomende fouten

- **Vergeten RFC1918-blokkering op WAN/ATTACK**: Zonder expliciete blokkade kan een gecompromitteerde test-VM of Kali-machine via de WAN-interface van OPNsense alsnog je thuis- of bedrijfsnetwerk scannen.
- **Hardware offloading aan laten staan op VirtIO NIC's**: Schakel in OPNsense onder *Interfaces > Settings* `Hardware CRC`, `TSO` en `LRO` uit; bij VirtIO-netwerkkaarten veroorzaakt offloading vaak wegvallende TCP-sessies.
- **AD-clients krijgen OPNsense als DNS in plaats van de Domain Controller**: Stel in de DHCP-server van VLAN 20 en 30 het IP van `DC01` (`10.10.20.10`) in als DNS-server, anders mislukt *domain join* en Group Policy.
- **Vergeten `bridge-vlan-aware yes` op `vmbr1`**: Zonder VLAN-awareness op de Linux-bridge worden 802.1Q-tags genegeerd en kunnen VM's op VLAN 20 de OPNsense-gateway niet bereiken.

## Controle achteraf

- Vanaf `DC01` (VLAN 20) reageert `ping 10.10.20.1` en resolvet DNS zowel interne domeinnamen als externe adressen (via DNS-forwarder naar OPNsense).
- Vanaf Kali (VLAN 99) wordt een ping of poortscan naar `10.10.10.1` (MGMT) en het fysieke host-subnet geblokkeerd en gelogd in OPNsense *Firewall > Log Files > Live View*.
- Een Windows 11-client in VLAN 30 kan lid worden van het Active Directory-domein in VLAN 20 via expliciet toegestane AD-poorten.
---
id: virt-lab-snapshot-tree-herhaalbare-testen
title: Gestructureerde snapshot-bomen gebruiken voor herhaalbare software- en securitytests zonder vervuiling
category: virtualisatie
subcategory: Infrastructuurlabs
description: Werkwijze om met vertakte snapshot-bomen in Proxmox VE, VMware of VirtualBox herhaalbare testscenario's uit te voeren zonder configuratievervuiling of schijfproblemen.
kind: procedure
platform: Hyper-V / VMware / VirtualBox / Proxmox
difficulty: beginner
tech: [Proxmox VE, VirtualBox, VMware Workstation, Hyper-V]
tags: [snapshots, snapshot-tree, testen, rollback, virtualisatie-lab, regressietest, herhaalbaarheid]
wp: [B1-K2-W2, P2-K2-W1]
related: [virtualbox-vboxmanage-basis, virt-dev-vagrant-libvirt-hyperv-providers, virt-dev-windows-sandbox-wsb-config]
status: practice
errorcodes: []
source: Proxmox VE Administration Guide - Snapshots | https://pve.proxmox.com/pve-docs/chapter-qm.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Tijdens het testen van software-installaties, Active Directory-migraties of security-exploits raakt een test-VM snel vervuild door restbestanden, registerwijzigingen of kapotte services. Met een gestructureerde snapshot-boom keer je binnen seconden terug naar een exact gedefinieerd vertrekpunt en vergelijk je verschillende scenario's vanuit dezelfde schone basis.

## Architectuur en kernbegrippen

Een VM-snapshot bevriest de huidige virtuele schijf als read-only ouderbestand en schrijft nieuwe wijzigingen weg naar een *differencing disk* (delta-bestand, zoals `qcow2`-overlay, VMDK-delta of AVHDX). Door vanuit één basissnapshot verschillende zijtakken te maken, ontstaat een **snapshot-boom** (*snapshot tree*).

| Boomlaag | Naamgevingsconventie | Inhoud | RAM meenemen (`vmstate`)? |
| --- | --- | --- | --- |
| Niveau 0 (Wortel) | `00-clean-os-patched` | Schone OS-installatie, guest tools, laatste updates | Nee (VM uitgeschakeld = kleinste & schoonste basis) |
| Niveau 1 (Basisrol) | `01-role-ad-installed` | Basisrol ingericht (bijv. AD/IIS/Docker), voor testdata | Nee (consistente schijfstatus) |
| Niveau 2A (Tak A) | `02a-test-patch-v2` | Specifiek updatescenario of firewall-testset | Optioneel (alleen voor snelle interactieve hervatting) |
| Niveau 2B (Tak B) | `02b-test-exploit-sim` | Security- of malware-simulatie vanaf Niveau 1 | Optioneel |

Let op: een snapshot is **geen back-up**. Omdat elke delta afhankelijk is van alle bovenliggende lagen, maakt een beschadigde basisschijf de hele boom onbruikbaar.

## Configuratie en commando's

Op **Proxmox VE** beheer je een snapshot-boom overzichtelijk via `qm`:

```bash change admin
qm snapshot 101 00-clean-os-patched --description "Schone Windows Server 2022 + VirtIO + updates"
qm snapshot 101 01-role-ad-installed --description "AD DS geinstalleerd, voor GPO-tests"
qm rollback 101 01-role-ad-installed
```

Op **VirtualBox** (voor lokale werkstationlabs) gebruik je `VBoxManage snapshot`:

```powershell change admin
VBoxManage snapshot "LAB-WEB01" take "00-clean-os-patched" --description "Ubuntu 24.04 basis"
VBoxManage snapshot "LAB-WEB01" take "01-nginx-configured" --description "Nginx + TLS basis"
VBoxManage snapshot "LAB-WEB01" restore "01-nginx-configured"
```

Inspecteer de volledige snapshot-structuur op Proxmox VE of VirtualBox zonder wijzigingen te maken:

```bash safe
qm listsnapshot 101
```

```powershell safe
VBoxManage snapshot "LAB-WEB01" list --machinereadable
```

## Voorbeeld

Uitvoer van `qm listsnapshot 101` met een nette vertakte boomstructuur:

```text output
`-> 00-clean-os-patched         2026-12-01 09:15:10     Schone Windows Server 2022 + VirtIO + updates
 `-> 01-role-ad-installed       2026-12-01 10:40:22     AD DS geinstalleerd, voor GPO-tests
  `-> 02a-gpo-hardening         2026-12-02 13:10:05     CIS benchmark GPO toegepast
  `-> 02b-kerberos-test         2026-12-03 11:05:44     Kerberos delegation lab
   `-> current                                          You are here!
```

## Veelvoorkomende fouten

- **Snapshots wekenlang laten staan in productie of grote labs**: Delta-bestanden groeien continu en kunnen net zo groot worden als de originele schijf, waardoor de datastore volloopt en I/O-prestaties sterk dalen.
- **Active Directory Domain Controller terugzetten in een multi-DC domein**: Een rollback van één DC terwijl andere DC's doorlopen veroorzaakt een **USN rollback**, waardoor AD-replicatie permanent breekt. Zet in een multi-DC lab altijd álle DC's tegelijk terug naar hetzelfde tijdstip (uitgeschakeld).
- **Live snapshots (met RAM) gebruiken over hypervisor-updates heen**: Na een QEMU- of VMware-upgrade kan de opgeslagen geheugenstatus incompatibel zijn; maak anker-snapshots (Niveau 0 en 1) daarom altijd met de VM uitgeschakeld.
- **Geen beschrijving of nummering gebruiken**: Namen als `test1`, `voor_wijziging` en `nieuw` maken de boom binnen een week onleesbaar.

## Controle achteraf

- `qm listsnapshot <vmid>` of `VBoxManage snapshot <naam> list` toont een logische nummering met duidelijke beschrijvingen.
- Oude, overbodige testtakken zijn opgeruimd met `qm delsnapshot <vmid> <naam>` zodat het schijfgebruik beheersbaar blijft.
- Na een rollback is de klok van de VM gesynchroniseerd met NTP/hosttijd voordat authenticatietests (zoals Kerberos/TLS) worden uitgevoerd.
---
id: virt-lab-virtuele-mac-ip-documentatie
title: Netwerk- en IP-administratie bijhouden voor virtualisatielabs en testclusters
category: virtualisatie
subcategory: Infrastructuurlabs
description: Praktische aanpak en voorbeeldsjabloon om VLAN's, subnetten, statische IP-adressen en virtuele MAC-adressen gestructureerd bij te houden voor virtualisatielabs.
kind: reference
platform: Multi-platform (Labs)
difficulty: beginner
tech: [IPAM, Proxmox VE, PowerShell, Bash]
tags: [ipam, documentatie, mac-adres, ip-plan, subnetting, dhcp-reservatie, virtualisatie-lab, cmdb]
wp: [B1-K2-W1, P2-K1-W2]
related: [vmware-workstation-lab-ip-plan-subnetten-berekenen, virt-lab-ad-firewall-router-segmentatie-lab, virtualisatie-nested-virtualisatie-labomgeving-opzetten]
status: practice
errorcodes: []
source: NetBox Documentation - IPAM & Virtualization | https://netboxlabs.com/docs/netbox/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zodra een virtualisatielab groeit naar meer dan vijf VM's met meerdere VLAN's, firewallregels en DHCP-reservaties, leidt losse documentatie snel tot dubbele IP-adressen, onvindbare diensten en kapotte testen. Een gestructureerde netwerk- en IP-administratie (lichtgewicht in Markdown/CSV of professioneel in een IPAM-tool zoals NetBox) houdt elk lab overzichtelijk en overdraagbaar.

## Architectuur en kernbegrippen

Een goede lab-administratie legt niet alleen het IP-adres vast, maar koppelt **VM-ID, hostnaam, VLAN, subnet, virtueel MAC-adres en functie** aan elkaar. Door vaste blokken binnen elk `/24`-subnet te reserveren, zie je direct aan het laatste octet wat voor apparaat het is.

| IP-bereik binnen `/24` | Vaste bestemming | Voorbeeld (`10.10.20.0/24`) |
| --- | --- | --- |
| `.1` - `.9` | Netwerkapparatuur en gateways | `.1` OPNsense gateway, `.2` core-switch |
| `.10` - `.49` | Infrastructuurservers (statisch) | `.10` DC01, `.11` DC02, `.20` DNS/DHCP, `.30` Ansible |
| `.50` - `.99` | Applicatie- en databaseservers (statisch) | `.50` Web01, `.51` App01, `.60` DB01 |
| `.100` - `.199` | DHCP-pool voor clients en dynamische test-VM's | `.100` - `.199` Windows/Linux werkplekken |
| `.200` - `.249` | DHCP-reservaties (op virtueel MAC-adres) | `.201` Test-printer / IoT / container-host |
| `.250` - `.254` | Tijdelijke migratie-, VIP- of failover-adressen | `.250` Keepalived VIP |

Voor lokale virtuele MAC-adressen (bijvoorbeeld bij handmatige toewijzing of DHCP-reservaties) gebruik je een **Locally Administered Address (LAA)** waarbij het tweede hex-teken `2`, `6`, `A` of `E` is (zoals `02:00:10:20:00:10`), zodat er nooit een conflict ontstaat met fysieke netwerkkaarten.

## Configuratie en commando's

Exporteer op een **Proxmox VE**-host automatisch alle VM-ID's, namen en virtuele MAC-adressen naar een overzichtelijke lijst voor je documentatie:

```bash safe
for vmid in $(qm list | awk 'NR>1 {print $1}'); do
  name=$(qm config "$vmid" | awk '/^name:/ {print $2}')
  net=$(qm config "$vmid" | grep -E '^net[0-9]+:' | tr '\n' ' ')
  echo "VMID=$vmid NAME=$name $net"
done
```

Exporteer op een **Hyper-V**-host alle VM-namen, gekoppelde virtual switches, VLAN-ID's, MAC-adressen en actuele IP-adressen naar een CSV-bestand:

```powershell safe
Get-VM | Get-VMNetworkAdapter | Select-Object VMName, SwitchName, MacAddress,
  @{Name="VlanId";Expression={$_.VlanSetting.AccessVlanId}},
  @{Name="IPAddresses";Expression={($_.IPAddresses -join "; ")}} |
  Export-Csv -Path "C:\Labs\lab-ip-overzicht.csv" -NoTypeInformation
```

Verifieer op een Linux-router of management-VM of er geen dubbele IP-adressen actief zijn in een subnet met `arp-scan` of de ARP-tabel:

```bash safe
ip neigh show
```

## Voorbeeld

Uitvoer van het Proxmox VE inventarisatiescript en het resulterende Markdown-overzicht:

```text output
VMID=100 NAME=fw-opnsense net0: virtio=BC:24:11:0A:10:01,bridge=vmbr0 net1: virtio=BC:24:11:0A:10:02,bridge=vmbr1
VMID=101 NAME=dc01-ad     net0: virtio=BC:24:11:0A:20:10,bridge=vmbr1,tag=20
VMID=102 NAME=web01-nginx net0: virtio=BC:24:11:0A:20:50,bridge=vmbr1,tag=20
VMID=105 NAME=kali-sec    net0: virtio=BC:24:11:0A:99:10,bridge=vmbr1,tag=99
```

## Veelvoorkomende fouten

- **VM klonen zonder nieuw MAC-adres te genereren**: Bij sommige hypervisors of handmatige configuraties behoudt een kloon hetzelfde MAC-adres, wat direct tot flapping switches en onbereikbare VM's leidt.
- **Statische IP's kiezen binnen de actieve DHCP-range**: Als `DC01` statisch `.105` krijgt terwijl de DHCP-pool `.100-.199` uitdeelt, ontstaat er een IP-conflict zodra een client dat adres toegewezen krijgt.
- **Documentatie alleen handmatig bijhouden**: Handmatige spreadsheets verouderen snel. Genereer de basisperiodiek automatisch via PowerShell/Bash of gebruik NetBox als *Single Source of Truth*.
- **Vergeten DNS-records (A en PTR) mee te nemen**: Alleen een IP-lijst zonder bijbehorende FQDN's maakt troubleshooting van TLS-certificaten en Active Directory onnodig lastig.

## Controle achteraf

- Elke VM in het lab heeft een uniek MAC-adres, uniek IP-adres en een gedocumenteerde VLAN-tag.
- Alle statische server-IP's liggen buiten de gedefinieerde DHCP-ranges op de router/DHCP-server.
- De geëxporteerde lijst (`lab-ip-overzicht.csv` of NetBox-inventaris) komt overeen met `ip neigh show` en de actieve DHCP-leases.
