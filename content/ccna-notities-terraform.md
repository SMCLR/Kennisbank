---
id: ccna-notitie-terraform
title: Terraform en Infrastructure as Code
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Leer wat Infrastructure as Code is, het verschil tussen provisioning en configuratiebeheer, mutable en immutable, procedural en declarative, en hoe Terraform werkt.
kind: concept
platform: Netwerkconcepten
version: CCNA 200-301
difficulty: gemiddeld
tech: [Terraform, Infrastructure as Code, HCL, Provisioning]
tags: [ccna, cursusnotities, terraform, iac, infrastructure-as-code, provisioning, declarative, immutable, hcl]
wp: [B1-K2-W2]
related: [ccna-notitie-ansible-puppet-chef, ccna-notitie-introduction-to-network-automation, ccna-notitie-software-defined-networking, ccna-notitie-rest-apis]
rights: Geen speciale rechten nodig
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

**Infrastructure as Code (IaC)** is het inrichten en beheren van infrastructuur (servers, netwerken, cloudresources) met machineleesbare configuratiebestanden (code) in plaats van handmatige configuratie (bijvoorbeeld via CLI of GUI).

Ansible, Puppet en Chef zijn voorbeelden van IaC-tools voor configuratiebeheer. Ansible beheert apparaatconfiguraties met meerdere bestanden (zoals inventory en playbooks).

**Terraform** is een IaC-tool voor provisioning die het aanmaken van infrastructuurresources automatiseert. IaC automatiseert uitrol en beheer van infrastructuur en zorgt voor consistentie, schaalbaarheid en herhaalbaarheid.

## Provisioning versus beheer

**Configuration Management** (bijvoorbeeld Ansible, Puppet, Chef)

- Beheert bestaande infrastructuur door software te installeren, instellingen te configureren en de systeemstatus te onderhouden.
- Zorgt voor consistentie door configuraties op meerdere apparaten toe te passen en af te dwingen.

**Infrastructure Provisioning**

- Maakt infrastructuurresources zoals servers en netwerkinfrastructuur aan, wijzigt ze en verwijdert ze.
- Richt zich op de initiële inrichting in plaats van doorlopend configuratiebeheer.

Configuration management-tools werken op systemen die al bestaan, terwijl provisioning-tools infrastructuur **vanaf nul opbouwen**.

Terraform (provisioning) en Ansible (configuration management) kunnen samenwerken: Terraform richt de infrastructuur in (VM's, netwerken, opslag enzovoort) en Ansible zorgt voor de doorlopende configuratie en het beheer.

```text
Terraform (provisioning)  -->  VM's, netwerken, opslag
Ansible (configuratie)    -->  software, instellingen, onderhoud
```

## Mutable versus immutable infrastructuur

Configuration management-tools gebruiken doorgaans een **mutable** (veranderlijke) aanpak:

- Infrastructuur kan na de uitrol worden aangepast (bijvoorbeeld updates, patches of configuratiewijzigingen).
- Wijzigingen worden ter plekke (in place) gedaan: bestaande resources worden bijgewerkt in plaats van vervangen.

Provisioning-tools gebruiken een **immutable** (onveranderlijke) aanpak:

- Infrastructuur kan na de uitrol niet worden aangepast. "Wijzigingen" betekenen dat de vorige resource door een nieuwe versie wordt vervangen.
- Geen **configuration drift**, omdat elke uitrol begint vanuit een nieuwe, vooraf gedefinieerde toestand.

| Kenmerk | Mutable | Immutable |
|---|---|---|
| Typische tools | Ansible, Puppet, Chef | Terraform |
| Wijziging | In place bijwerken | Vervangen door nieuwe versie |
| Configuration drift | Mogelijk | Geen |

## Procedural versus declarative

**Procedural** (ook imperative)

- Volgt **expliciete stappen** in een **vaste volgorde** om het gewenste resultaat te bereiken.
- De gebruiker moet elke actie definiëren om de infrastructuur te configureren.
- Geeft meer controle dan een declaratieve aanpak.

**Declarative**

- Definieert de gewenste **eindtoestand**.
- De tool (bijvoorbeeld Terraform) bepaalt zelf de stappen om het doel te bereiken.
- Makkelijker te onderhouden en zorgt voor consistentie tussen uitrollen.

Een procedurele aanpak richt zich op **hoe** je wijzigingen doorvoert (expliciete stappen):

```cisco
hostname R1
interface g0/1
 ip address 192.168.1.1 255.255.255.0
 no shutdown
```

- "Configureer de hostname van de router met `hostname R1`"
- "Configureer het IP-adres van G0/1 met `ip address 192.168.1.1 255.255.255.0`"
- "Schakel de interface in met `no shutdown`"
- enzovoort

Een declaratieve aanpak richt zich op **wat** de eindtoestand moet zijn:

- "Maak een router met de naam R1 met IP-adres 192.168.1.1/24 op interface G0/1 en zorg dat de interface is ingeschakeld."

## Terraform

Terraform is een open-source IaC-tool, ontwikkeld door HashiCorp (in 2025 overgenomen door IBM). Het is vooral een **provisioning**-tool voor het uitrollen van infrastructuurresources op diverse cloud- en on-premises-platformen.

- Deze platformen heten **providers** en omvatten AWS, Azure, GCP, Kubernetes en nog veel meer (1000+).
- Hieronder vallen ook integraties met Cisco-platformen zoals **Catalyst Center**, **ACI** en **IOS XE**.
- Terraform communiceert met de providers via hun API's.

Net als Ansible gebruikt Terraform een **push**-model en is het **agentless**: er is geen software-agent nodig op de infrastructuur die wordt ingericht of beheerd.

Belangrijkste onderdelen: **Terraform Core**, **configuratiebestanden**, **state file** en **providers**.

### De basisworkflow

De basisworkflow van Terraform bestaat uit **drie stappen**:

1. **Write**: definieer de gewenste toestand van je infrastructuurresources in configuratiebestanden.
2. **Plan**: controleer de wijzigingen die worden uitgevoerd voordat je ze toepast.
3. **Apply**: voer het plan uit om de infrastructuurresources in te richten en te beheren.

```bash
terraform init
terraform plan
terraform apply
```

### Taal

Terraform Core is geschreven in **Go**, maar de configuratiebestanden zijn geschreven in **HashiCorp Configuration Language (HCL)**.

- HCL is een voorbeeld van een **domain-specific language (DSL)**: een taal die voor een bepaald doel is gespecialiseerd.
- Omdat DSL's gespecialiseerd zijn, kun je er complexe taken mee uitvoeren met veel minder moeite dan met een algemene taal als Python of Go.

Een eenvoudig voorbeeld van HCL:

```text
resource "aws_instance" "voorbeeld" {
  ami           = "ami-12345678"
  instance_type = "t2.micro"
}
```

## Onthoud

- **IaC**: infrastructuur inrichten en beheren met machineleesbare configuratiebestanden in plaats van handmatige CLI/GUI-configuratie.
- **Configuration management** (Ansible, Puppet, Chef): beheert bestaande infrastructuur (software, instellingen, systeemstatus).
- **Infrastructure provisioning** (Terraform): maakt infrastructuurresources aan, wijzigt en verwijdert ze.
- **Mutable**: aanpassen na uitrol is mogelijk. **Immutable**: geen aanpassing na uitrol, een wijziging betekent vervangen door een nieuwe versie.
- **Procedural** (imperative): expliciete stappen in vaste volgorde. **Declarative**: definieer de eindtoestand en de tool bepaalt de stappen.
- Terraform is open source (HashiCorp) en gebruikt **providers** (AWS, Azure, GCP, Kubernetes enzovoort) via hun API's. Het werkt met een **push**-model en is **agentless**.
- Hoofdonderdelen: Terraform Core, configuratiebestanden, state file, providers.
- Workflow: **Write**, **Plan**, **Apply**.
- Terraform Core is in **Go** geschreven, de configuratiebestanden in **HCL** (een DSL).

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 63: Terraform, uitleg](https://www.youtube.com/watch?v=VAwUaffejWU)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
