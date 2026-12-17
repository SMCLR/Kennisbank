---
id: oefenopdracht-terraform-azure-resourcegroep
title: Oefenopdracht: Een resourcegroep en opslagaccount aanmaken met Terraform plan, apply en destroy
category: oefenopdrachten
subcategory: automatisering
description: Schrijf een kleine Terraform-configuratie voor Azure, lees het plan en ruim de resources daarna weer op.
kind: template
platform: Windows of Linux met Terraform en Azure CLI
difficulty: gemiddeld
tech: [Terraform, Azure, Azure CLI]
tags: [oefenopdracht, terraform, azure, iac, plan, destroy]
wp: [B1-K1-W3, B1-K3-W1]
status: general
source: HashiCorp Terraform documentatie | https://developer.hashicorp.com/terraform | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert de basiscyclus van Terraform: schrijven, plan lezen, toepassen en opruimen. Je ziet dat het plan vooraf toont wat er gaat veranderen.

## Voorbereiding

Je hebt Terraform, de Azure CLI en een Azure-abonnement voor oefenen. Maak een lege map `tf-oefen` en log in met `az login`. Noteer je abonnements-ID met `az account show --query id -o tsv`.

## Opdracht

1. Maak in de map het bestand `main.tf` met een provider, een resourcegroep en een opslagaccount.
2. Initialiseer de map, controleer de opmaak en valideer de configuratie.
3. Maak een plan, bewaar het in een bestand en lees het. Welke resources worden toegevoegd?
4. Pas het plan toe en controleer in de portal of met de Azure CLI dat de resources bestaan.
5. Voer het plan opnieuw uit zonder wijzigingen. Wat meldt Terraform nu?

## Voorbeeldcommando's

Een opslagaccountnaam is 3 tot 24 tekens, alleen kleine letters en cijfers, en moet wereldwijd uniek zijn.

```text
provider "azurerm" {
  features {}
  subscription_id = "<abonnements-id>"
}

resource "azurerm_resource_group" "oefen" {
  name     = "rg-oefen-terraform"
  location = "westeurope"
}

resource "azurerm_storage_account" "oefen" {
  name                     = "stoefen<unieke-cijfers>"
  resource_group_name      = azurerm_resource_group.oefen.name
  location                 = azurerm_resource_group.oefen.location
  account_tier             = "Standard"
  account_replication_type = "LRS"
}
```

```bash safe
terraform init
terraform fmt
terraform validate
terraform plan -out=tfplan
az group show --name rg-oefen-terraform
```

```bash change
terraform apply tfplan
```

## Opruimen

Let op: `destroy` verwijdert alle resources uit deze configuratie, inclusief de gegevens in het opslagaccount. Gebruik het alleen in je oefenomgeving.

```bash danger
terraform destroy
```

## Controle achteraf

- Het plan toonde twee resources die worden toegevoegd (`2 to add`).
- Na het toepassen toont `az group show` de resourcegroep.
- Een tweede plan meldt dat er niets te wijzigen is.
- Na `terraform destroy` bestaat de resourcegroep niet meer.
- Je kunt uitleggen waarom het planbestand `tfplan` niet in versiebeheer hoort.

---
id: oefenopdracht-docker-eigen-bridge-netwerk
title: Oefenopdracht: Containers via een eigen bridge-netwerk op naam laten communiceren
category: oefenopdrachten
subcategory: virtualisatie
description: Maak een user-defined netwerk en toon aan dat containers elkaar daar wel op naam vinden en op het standaardnetwerk niet.
kind: template
platform: Linux met Docker Engine
difficulty: beginner
tech: [Docker, Nginx, BusyBox]
tags: [oefenopdracht, docker, netwerk, bridge, dns, container]
wp: [B1-K1-W2]
status: general
source: Docker documentatie | https://docs.docker.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert dat containers op een zelfgemaakt bridge-netwerk elkaar op naam vinden, en dat dit op het standaard bridge-netwerk niet werkt.

## Voorbereiding

Je hebt Docker Engine en toegang tot een image-bron. Je gebruikt de images `nginx:stable` en `busybox`.

## Opdracht

1. Start een Nginx-container `web1` op het standaardnetwerk. Probeer vanuit een tweede container `web1` op naam te pingen.
2. Maak een eigen netwerk `labnet` en bekijk de instellingen, zoals het subnet.
3. Start een Nginx-container `web2` op `labnet`.
4. Ping `web2` op naam vanuit een tijdelijke container op `labnet`.
5. Bekijk welke containers in `labnet` zitten.

## Voorbeeldcommando's

```bash change
docker run -d --name web1 nginx:stable
docker network create labnet
docker run -d --name web2 --network labnet nginx:stable
```

```bash safe
docker run --rm busybox ping -c 2 web1
docker run --rm --network labnet busybox ping -c 2 web2
docker network inspect labnet
docker network ls
```

De eerste ping mislukt met een melding dat het adres onbekend is. De tweede lukt, omdat Docker op een user-defined netwerk een ingebouwde DNS-service biedt.

## Opruimen

Het onderstaande stopt en verwijdert de testcontainers en het netwerk.

```bash danger
docker rm -f web1 web2
docker network rm labnet
```

## Controle achteraf

- De ping naar `web1` op het standaardnetwerk gaf een naamfout.
- De ping naar `web2` op `labnet` gaf antwoord.
- `docker network inspect labnet` toont `web2` onder de containers.
- Je kunt in een zin uitleggen waarom je voor eigen toepassingen een eigen netwerk gebruikt.
- Na het opruimen staat `labnet` niet meer in `docker network ls`.

---
id: oefenopdracht-docker-herstartbeleid-healthcheck
title: Oefenopdracht: Een herstartbeleid en healthcheck instellen voor een container
category: oefenopdrachten
subcategory: virtualisatie
description: Laat een container na een crash automatisch herstarten en toon de gezondheidsstatus via een healthcheck.
kind: template
platform: Linux met Docker Engine
difficulty: gemiddeld
tech: [Docker, Nginx]
tags: [oefenopdracht, docker, healthcheck, restart, container, beschikbaarheid]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: Docker documentatie | https://docs.docker.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert twee dingen: een herstartbeleid dat een gecrashte container weer start, en een healthcheck die laat zien of de toepassing zelf nog werkt.

## Voorbereiding

Je hebt Docker Engine en sudo-rechten op de host. De healthcheck controleert of het bestand `index.html` van Nginx bestaat.

## Opdracht

1. Start een Nginx-container met herstartbeleid `on-failure:3` en een healthcheck.
2. Wacht enkele seconden en lees de gezondheidsstatus uit.
3. Verwijder het bestand `index.html` in de container en kijk hoe de status verandert.
4. Zoek het proces-ID van de container op en beeindig het proces met signaal 9 vanaf de host. Dat lijkt op een crash.
5. Lees het aantal herstarts uit.

## Voorbeeldcommando's

```bash change
docker run -d --name hc1 --restart on-failure:3 \
  --health-cmd "test -f /usr/share/nginx/html/index.html" \
  --health-interval 5s --health-retries 2 nginx:stable
docker exec hc1 rm /usr/share/nginx/html/index.html
sudo kill -9 $(docker inspect -f '{{.State.Pid}}' hc1)
```

```bash safe
docker inspect -f '{{.State.Health.Status}}' hc1
docker ps --filter name=hc1
docker inspect -f '{{.RestartCount}}' hc1
```

De status gaat van `starting` naar `healthy`, na het verwijderen van het bestand naar `unhealthy`. Een container die je zelf met `docker stop` stopt, wordt niet door het beleid herstart.

## Opruimen

```bash danger
docker rm -f hc1
```

## Controle achteraf

- De status was eerst `healthy` en daarna `unhealthy`.
- Na het beeindigen van het proces draaide de container weer.
- `RestartCount` is minstens 1.
- Je kunt uitleggen dat een herstartbeleid alleen een gestopt proces oppakt, en een healthcheck ook een proces dat draait maar niet meer werkt.

---
id: oefenopdracht-minikube-deployment-schalen
title: Oefenopdracht: Een applicatie uitrollen en schalen op een minikube-cluster
category: oefenopdrachten
subcategory: virtualisatie
description: Maak een deployment en service met kubectl, schaal naar drie replica's en zie een verwijderde pod terugkomen.
kind: template
platform: Linux, Windows of macOS met minikube en kubectl
difficulty: gemiddeld
tech: [Kubernetes, minikube, kubectl]
tags: [oefenopdracht, kubernetes, minikube, deployment, schalen, pod]
wp: [B1-K1-W2, B1-K2-W2]
status: general
source: minikube documentatie | https://minikube.sigs.k8s.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert dat een deployment het gewenste aantal pods bewaakt: bij een schaalopdracht of een verwijderde pod stuurt Kubernetes bij.

## Voorbereiding

Je hebt minikube en kubectl geinstalleerd, plus een containerruntime zoals Docker. Start het cluster en controleer de nodestatus.

## Opdracht

1. Start minikube en controleer of de node `Ready` is.
2. Maak een deployment `web` met het image `nginx:stable`.
3. Maak er een service van het type NodePort voor op poort 80.
4. Bekijk de pods en vraag de URL van de service op. Test die met curl.
5. Schaal de deployment naar drie replica's.
6. Verwijder een van de pods en kijk wat er gebeurt.

## Voorbeeldcommando's

```bash change
minikube start --driver=docker
kubectl create deployment web --image=nginx:stable
kubectl expose deployment web --port=80 --type=NodePort
kubectl scale deployment web --replicas=3
kubectl delete pod <podnaam>
```

```bash safe
kubectl get nodes
kubectl get pods -o wide
kubectl get deployment web
minikube service web --url
```

Direct na het verwijderen van een pod toont `kubectl get pods` een nieuwe pod die wordt aangemaakt. Het aantal blijft drie.

## Opruimen

De volgende commando's verwijderen de oefenresources en het hele minikube-cluster.

```bash danger
kubectl delete service web
kubectl delete deployment web
minikube delete
```

## Controle achteraf

- `kubectl get deployment web` toonde `3/3` gereed.
- Na het verwijderen van een pod was er binnen enkele seconden weer een nieuwe.
- De service gaf met curl de Nginx-startpagina.
- Je kunt uitleggen wat het verschil is tussen een pod, een deployment en een service.

---
id: oefenopdracht-proxmox-vzdump-back-up-herstel
title: Oefenopdracht: Een back-up van een Proxmox-VM maken met vzdump en terugzetten als nieuwe VM
category: oefenopdrachten
subcategory: virtualisatie
description: Maak een back-up in snapshotmodus en herstel die onder een nieuw VM-ID om de werking te controleren.
kind: template
platform: Proxmox VE
difficulty: gemiddeld
tech: [Proxmox VE, vzdump, qmrestore]
tags: [oefenopdracht, proxmox, vzdump, back-up, herstel, vm]
wp: [B1-K1-W2, B1-K3-W2]
status: general
source: Proxmox VE documentatie | https://pve.proxmox.com/pve-docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een back-up is pas betrouwbaar als je hebt laten zien dat je hem kunt terugzetten. Je maakt een back-up van een testmachine en zet die terug als tweede VM.

## Voorbereiding

Je hebt een Proxmox-node met een draaiende testVM met ID 100 (pas aan naar jouw ID) en een opslag die back-ups mag bevatten, hier `local`. Je werkt in de shell van de node.

## Opdracht

1. Controleer welke VM's er zijn en welke opslag beschikbaar is.
2. Maak een back-up van VM 100 in snapshotmodus met zstd-compressie.
3. Zoek het back-upbestand op in de dump-map van de opslag.
4. Zet de back-up terug als VM 101 met nieuwe unieke MAC-adressen.
5. Start VM 101 pas nadat je VM 100 heeft stilgezet of de netwerkinstellingen hebt gecontroleerd, anders krijg je dubbele IP-adressen.
6. Controleer dat VM 101 opstart en dezelfde gegevens bevat.

## Voorbeeldcommando's

```bash safe
qm list
pvesm status
ls -lh /var/lib/vz/dump/
```

```bash change
vzdump 100 --mode snapshot --storage local --compress zstd
qmrestore /var/lib/vz/dump/vzdump-qemu-100-<datum>.vma.zst 101 --storage local-lvm --unique 1
qm start 101
```

Snapshotmodus houdt de VM draaiend. Voor een consistente back-up van een database is de QEMU-guestagent in de VM nuttig.

## Opruimen

Let op: het onderstaande verwijdert VM 101 met zijn schijven. Controleer eerst het ID.

```bash danger
qm stop 101
qm destroy 101
```

## Controle achteraf

- `vzdump` meldde een geslaagde taak en het bestand staat in de dump-map.
- `qm list` toont naast VM 100 ook VM 101.
- VM 101 startte op en bevatte het testbestand dat je in VM 100 had gemaakt.
- Je kunt uitleggen waarom een hersteltest iets anders bewijst dan een geslaagde back-uptaak.

---
id: oefenopdracht-virtualbox-geisoleerd-labnetwerk
title: Oefenopdracht: Een geïsoleerd labnetwerk bouwen met VirtualBox-netwerkmodi
category: oefenopdrachten
subcategory: virtualisatie
description: Vergelijk NAT, NAT-netwerk, host-only en intern netwerk en bouw een lab waarin VM's elkaar zien maar het LAN niet.
kind: template
platform: VirtualBox met twee Linux-VM's
difficulty: gemiddeld
tech: [VirtualBox, VBoxManage, Linux]
tags: [oefenopdracht, virtualbox, netwerk, nat, intern netwerk, lab]
wp: [B1-K1-W2, P2-K1-W1]
status: general
source: VirtualBox handleiding | https://www.virtualbox.org/manual/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert de netwerkmodi van VirtualBox kennen en kiest de modus die past bij een afgeschermd lab.

## Voorbereiding

Je hebt twee uitgeschakelde Linux-VM's, `VM1` en `VM2`. Noteer eerst per modus wat je verwacht.

| Modus | VM naar internet | VM naar VM | Host naar VM |
|---|---|---|---|
| NAT | ja | nee | alleen met port forwarding |
| NAT-netwerk | ja | ja | alleen met port forwarding |
| Host-only | nee | ja | ja |
| Intern netwerk | nee | ja, zelfde netwerknaam | nee |

## Opdracht

1. Zet beide VM's op een intern netwerk met de naam `labintern`.
2. Start de VM's. Er is geen DHCP, dus geef elke VM een vast IP-adres in het subnet 192.168.50.0/24.
3. Ping van VM1 naar VM2.
4. Probeer vanuit VM1 het internet en je eigen router te pingen. Dat moet mislukken.
5. Probeer vanaf de host VM1 te pingen. Ook dat mislukt.
6. Zet VM1 daarna op NAT-netwerk en vergelijk het resultaat met je tabel.

## Voorbeeldcommando's

```bash change
VBoxManage modifyvm "VM1" --nic1 intnet --intnet1 labintern
VBoxManage modifyvm "VM2" --nic1 intnet --intnet1 labintern
```

In de gast (de interfacenaam kan afwijken, controleer met `ip link`):

```bash change
sudo ip addr add 192.168.50.11/24 dev enp0s3
```

```bash safe
ping -c 2 192.168.50.12
ping -c 2 8.8.8.8
```

## Controle achteraf

- VM1 en VM2 pingen elkaar op `labintern`.
- Het internet en de router zijn vanuit het lab niet bereikbaar.
- Je tabel klopte, of je kunt uitleggen waar je verwachting afweek.
- Je kunt uitleggen waarom een intern netwerk geschikt is voor het testen van malware of een eigen DHCP-server zonder het LAN te storen.

---
id: oefenopdracht-esxi-installeren-beheernetwerk
title: Oefenopdracht: ESXi installeren in een lab en het beheernetwerk instellen via de DCUI
category: oefenopdrachten
subcategory: virtualisatie
description: Installeer ESXi, geef het beheer een vast IP-adres en meld aan via de Host Client.
kind: template
platform: VMware ESXi in een lab
difficulty: gemiddeld
tech: [VMware ESXi, DCUI, Host Client]
tags: [oefenopdracht, esxi, dcui, beheernetwerk, installatie, vmware]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: VMware | https://www.vmware.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je installeert een ESXi-host in een lab en stelt het beheernetwerk in, zodat je de host via een browser kunt beheren.

## Voorbereiding

Je hebt de ESXi-installatie-ISO en een labmachine of geneste VM met voldoende geheugen, een lege schijf en een netwerkkaart. Zorg bij een geneste VM dat hardwarevirtualisatie wordt doorgegeven. Kies een vrij IP-adres in je labnetwerk, bijvoorbeeld 192.168.10.20/24, en noteer de gateway.

## Opdracht

1. Start vanaf de ISO en volg de installatie: licentievoorwaarden accepteren, schijf kiezen, toetsenbordindeling kiezen en een rootwachtwoord instellen.
2. Start na de installatie opnieuw op. Let op: de gekozen schijf wordt gewist.
3. Open in de DCUI Configure Management Network.
4. Kies bij IPv4 Configuration een vast adres en vul adres, subnetmasker en gateway in. Stel bij DNS Configuration de hostnaam in.
5. Sluit af met Esc en bevestig de wijziging met Y.
6. Gebruik Test Management Network om de gateway te pingen.
7. Open vanaf een andere machine `https://192.168.10.20/ui` en meld aan als `root`.

## Voorbeeldcommando's

Vanaf je beheermachine controleer je de bereikbaarheid.

```powershell safe
Test-NetConnection 192.168.10.20 -Port 443
```

Het wachtwoord voer je alleen in op het aanmeldscherm, nooit in scripts: gebruik `<wachtwoord>` in je eigen notities.

## Controle achteraf

- De DCUI toont het vaste IP-adres en de hostnaam.
- Test Management Network geeft voor de gateway OK.
- `Test-NetConnection` meldt `TcpTestSucceeded : True` op poort 443.
- De Host Client toont het dashboard van de host.
- Je kunt uitleggen waarom de DCUI nodig is als het beheernetwerk niet werkt.

---
id: oefenopdracht-desktop-pc-samenstellen
title: Oefenopdracht: Een desktop-pc samenstellen uit losse onderdelen en de POST controleren
category: oefenopdrachten
subcategory: servicedesk
description: Controleer de compatibiliteit van onderdelen, bouw de pc ESD-veilig in en verklaar eventuele piepcodes of foutlampjes.
kind: template
platform: Desktop-pc, hardware
difficulty: beginner
tech: [Hardware, UEFI, POST]
tags: [oefenopdracht, hardware, pc-bouw, post, esd, compatibiliteit]
wp: [B1-K1-W1, B1-K2-W1]
status: unverified
---

## Doel

Je bouwt een pc die werkt en weet wat je moet doen als de eerste start mislukt.

## Voorbereiding

Je hebt moederbord, processor, werkgeheugen, opslag, voeding, behuizing en koeler (en videokaart als de processor geen eigen beeld geeft). Lees de handleiding van het moederbord. Werk op een stroefvrije ondergrond, met een antistatische polsband of raak regelmatig het metalen frame van de behuizing aan.

## Opdracht

1. Controleer vooraf de compatibiliteit en leg die vast in een tabel.
2. Monteer de processor en de koeler, plaats het geheugen in de aanbevolen slots en bouw het moederbord in de behuizing.
3. Sluit de voeding aan: hoofdconnector, processorstroom en eventueel videokaartstroom. Sluit de frontpaneelkabels aan volgens het schema in de handleiding.
4. Start eerst met het minimum: processor, een geheugenmodule en beeldkaart.
5. Leg vast wat de POST laat zien: beeld, piepcodes of lampjes. Zoek de betekenis in de handleiding van de fabrikant, want codes verschillen per fabrikant.
6. Als de pc start, voeg opslag en overige onderdelen toe en open de UEFI-instellingen.

| Controle | Voorbeeld |
|---|---|
| Processorvoet | past processor op moederbord |
| Geheugentype | DDR4 of DDR5, past bij moederbord |
| Afmeting | moederbord past in behuizing |
| Voeding | genoeg vermogen en juiste connectoren |
| Koeler | past op de voet en in de behuizing |

## Controle achteraf

- De pc doorloopt de POST en toont het UEFI-scherm.
- UEFI toont de juiste processor, hoeveelheid geheugen en opslag.
- Je hebt de bevindingen bij een mislukte start genoteerd met de uitleg uit de handleiding.
- Je kunt uitleggen waarom je het moederbord niet zonder antistatische maatregelen aanraakt.

---
id: oefenopdracht-bios-uefi-firmware-bijwerken
title: Oefenopdracht: De BIOS- of UEFI-firmware van een pc veilig bijwerken
category: oefenopdrachten
subcategory: servicedesk
description: Stel de huidige versie vast, schort BitLocker op, voer de update uit en controleer daarna de instellingen.
kind: template
platform: Windows 11 op een testpc of laptop
difficulty: gemiddeld
tech: [UEFI, BitLocker, PowerShell]
tags: [oefenopdracht, bios, uefi, firmware, bitlocker, update]
wp: [B1-K1-W1, B1-K3-W2]
status: general
source: Microsoft Learn | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je werkt de firmware bij zonder dat het toestel onbruikbaar wordt of BitLocker om de herstelsleutel vraagt.

## Voorbereiding

Gebruik een testtoestel, geen productiemachine. Sluit een laptop aan op de netvoeding en zorg dat de accu voldoende geladen is. Bewaar de BitLocker-herstelsleutel op een veilige plek buiten het toestel. Haal de update alleen van de website van de fabrikant van het toestel.

## Opdracht

1. Lees de huidige versie en het moederbordmodel uit.
2. Zoek bij de fabrikant de nieuwste versie en lees de releasenotities. Is de update nodig voor jouw situatie?
3. Controleer of BitLocker aanstaat en noteer de herstelsleutel.
4. Schort BitLocker op voor een herstart.
5. Voer de update uit zoals de fabrikant voorschrijft. Zet het toestel tijdens de update nooit uit.
6. Controleer na de herstart de versie, de datum en de belangrijke UEFI-instellingen zoals Secure Boot en de opstartvolgorde.
7. Hervat BitLocker.

## Voorbeeldcommando's

```powershell safe
Get-CimInstance Win32_BIOS | Select-Object Manufacturer, SMBIOSBIOSVersion, ReleaseDate
Get-CimInstance Win32_BaseBoard | Select-Object Manufacturer, Product
Get-BitLockerVolume -MountPoint "C:"
manage-bde -protectors -get C:
```

```powershell change
Suspend-BitLocker -MountPoint "C:" -RebootCount 1
```

Na de update en een geslaagde start:

```powershell change
Resume-BitLocker -MountPoint "C:"
Confirm-SecureBootUEFI
```

## Controle achteraf

- De BIOS-versie en datum komen overeen met de geinstalleerde update.
- Het toestel startte zonder vraag om de herstelsleutel.
- `Get-BitLockerVolume` toont de beveiliging weer als aan.
- Secure Boot en opstartvolgorde zijn zoals vooraf genoteerd.
- Je kunt uitleggen waarom een stroomonderbreking tijdens een firmware-update gevaarlijk is.

---
id: oefenopdracht-klanttevredenheid-analyseren
title: Oefenopdracht: De uitkomsten van een klanttevredenheidsonderzoek analyseren en verbeteracties formuleren
category: oefenopdrachten
subcategory: servicedesk
description: Bereken scores per categorie, zoek patronen in de opmerkingen en stel concrete verbeteracties op.
kind: template
platform: Spreadsheet of PowerShell
difficulty: beginner
tech: [Excel, PowerShell, CSV]
tags: [oefenopdracht, servicedesk, klanttevredenheid, csat, analyse, verbeteracties]
wp: [B1-K3-W1, B1-K3-W2]
status: unverified
---

## Doel

Je maakt van ruwe enquêtegegevens een korte analyse met bruikbare verbeteracties voor de servicedesk.

## Voorbereiding

Een servicedesk vroeg tien klanten na een melding om een score van 1 (slecht) tot 5 (uitstekend) per onderdeel. Zet de gegevens in een spreadsheet of in een csv-bestand `enquete.csv`.

| Klant | Bereikbaarheid | Oplostijd | Vakkundigheid | Communicatie |
|---|---|---|---|---|
| 1 | 4 | 2 | 5 | 3 |
| 2 | 5 | 3 | 4 | 4 |
| 3 | 3 | 2 | 5 | 3 |
| 4 | 4 | 1 | 4 | 2 |
| 5 | 5 | 3 | 5 | 4 |
| 6 | 2 | 2 | 4 | 3 |
| 7 | 4 | 2 | 5 | 3 |
| 8 | 3 | 3 | 4 | 4 |
| 9 | 5 | 2 | 5 | 3 |
| 10 | 4 | 4 | 4 | 3 |

Bij de opmerkingen stond onder meer: "Ik hoorde pas na drie dagen iets", "De medewerker was aardig maar ik kreeg geen update" en "Mijn probleem kwam na een week terug".

## Opdracht

1. Bereken per categorie het gemiddelde.
2. Bereken per categorie het percentage tevreden klanten (score 4 of 5).
3. Rangschik de categorieën en kies de zwakste.
4. Groepeer de opmerkingen in thema's.
5. Formuleer per thema een verbeteractie met een eigenaar en een meetbaar doel.

## Voorbeeldcommando's

```powershell safe
Import-Csv .\enquete.csv | ForEach-Object { [double]$_.Oplostijd } | Measure-Object -Average
```

## Controle achteraf

- Je gemiddelden zijn: bereikbaarheid 3,9, oplostijd 2,4, vakkundigheid 4,5 en communicatie 3,2.
- Het percentage tevreden is 70, 10, 100 en 30.
- Je koos oplostijd als zwakste punt en communicatie als tweede.
- Elke actie is concreet, bijvoorbeeld een statusupdate na uiterlijk twee werkdagen, met een eigenaar en een doel voor de volgende meting.
- Je kunt uitleggen waarom tien antwoorden te weinig zijn voor harde conclusies.
