---
id: ccna-notitie-ansible-puppet-chef
title: Ansible, Puppet en Chef (configuration management)
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Je leert wat configuration drift en provisioning zijn en hoe Ansible, Puppet en Chef configuraties centraal beheren, met hun bestanden, poorten en push- of pull-model.
kind: reference
platform: Netwerkautomatisering
version: CCNA 200-301
difficulty: gemiddeld
tech: [Ansible, Puppet, Chef, configuration management]
tags: [ccna, cursusnotities, ansible, puppet, chef, configuration drift, provisioning, playbook, agentless, automatisering]
wp: [B1-K2-W2]
related: [ccna-notitie-json-xml-yaml, ccna-notitie-introduction-to-network-automation, ccna-notitie-software-defined-networking, ccna-notitie-terraform]
rights: Geen speciale rechten nodig
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

In grote netwerken is het niet praktisch om apparaten één voor één te configureren. Configuration management tools als Ansible, Puppet en Chef automatiseren dit. Dit artikel legt de problemen uit die ze oplossen en vergelijkt de drie tools.

## Configuration drift

**Configuration drift** is wanneer individuele wijzigingen in de loop van de tijd ervoor zorgen dat de configuratie van een apparaat afwijkt van de standaard- of juiste configuratie zoals het bedrijf die heeft vastgelegd.

- Elk apparaat heeft unieke onderdelen (IP-adressen, hostname enzovoort), maar het grootste deel van de configuratie volgt meestal standaardtemplates die door de netwerkarchitecten of engineers van het bedrijf zijn ontworpen.
- Wanneer individuele engineers wijzigingen maken, bijvoorbeeld om problemen op te lossen of configuraties te testen, kan de configuratie van een apparaat van de standaard afdrijven.
- Van deze wijzigingen en de redenen ervoor worden geen aantekeningen bewaard.
- Dit kan later tot problemen leiden.

Ook zonder automatiseringstools is het verstandig om standaardpraktijken voor configuratiebeheer te hebben:

- Sla bij elke wijziging de config op als tekstbestand in een gedeelde map.
- Gebruik een vast naamgevingssysteem, bijvoorbeeld `hostname_yyyymmdd`.
- Dit systeem heeft gebreken: een engineer kan vergeten de nieuwe config in de map te zetten. Welke is dan de "juiste" config?
- Zelfs als configuraties netjes worden opgeslagen, is niet gegarandeerd dat ze overeenkomen met de standaard.

## Configuration provisioning

**Configuration provisioning** is hoe configuratiewijzigingen op apparaten worden toegepast, inclusief het configureren van nieuwe apparaten.

- Traditioneel gebeurt dit door één voor één via SSH met de apparaten te verbinden. Dat is niet praktisch in grote netwerken.
- Met configuration management tools zoals Ansible, Puppet en Chef voer je wijzigingen op grote schaal door, met een fractie van de tijd en moeite.

Twee essentiële onderdelen:

- Templates
- Variables

De templates bevatten de standaardconfiguratie met plaatshouders; de variabelen leveren de unieke waarden per apparaat. Samen leveren ze een complete configuratie.

## Configuration management tools

- Dit zijn netwerkautomatiseringstools die het centraal beheren van grote aantallen netwerkapparaten mogelijk maken.
- Voor de CCNA-certificering moet je Ansible, Puppet en Chef kennen.
- De tools zijn oorspronkelijk ontwikkeld na de opkomst van VM's, zodat systeembeheerders het aanmaken, configureren en verwijderen van VM's konden automatiseren. Ze worden ook veel gebruikt om netwerkapparaten te beheren.

Taken die je ermee kunt uitvoeren:

- Op grote schaal configuraties voor nieuwe apparaten genereren.
- Configuratiewijzigingen doorvoeren (op alle apparaten of op een deelverzameling).
- Apparaatconfiguraties controleren op naleving van vastgelegde standaarden (compliance).
- Configuraties vergelijken tussen apparaten, en tussen verschillende versies van de configuratie op hetzelfde apparaat.

## Ansible

- Ansible is een configuration management tool van Red Hat.
- Ansible zelf is geschreven in Python.
- Ansible is **agentless**: er hoeft geen speciale software op de beheerde apparaten te draaien.
- Ansible gebruikt SSH om met apparaten te verbinden, configuratiewijzigingen door te voeren, informatie op te halen enzovoort.
- Ansible gebruikt een **push-model**: de Ansible-server (control node) maakt via SSH verbinding met de beheerde apparaten en *pusht* configuratiewijzigingen naar ze toe. Puppet en Chef gebruiken een *pull-model*.

Na het installeren van Ansible maak je meerdere tekstbestanden aan:

| Bestand | Functie | Formaat |
|---------|---------|---------|
| Playbooks | "Blauwdrukken van automatiseringstaken"; beschrijven de logica en acties die Ansible moet uitvoeren | YAML |
| Inventory | Lijst van de apparaten die Ansible beheert, met kenmerken zoals de rol (access switch, core switch, WAN-router, firewall enzovoort) | INI, YAML of andere formaten |
| Templates | Stellen de configuratiefile van een apparaat voor, maar zonder concrete waarden voor de variabelen | Jinja2 |
| Variables | Lijsten van variabelen en hun waarden; deze worden in de templates ingevuld om complete configuratiebestanden te maken | YAML |

## Puppet

- Puppet is een configuration management tool geschreven in Ruby.
- Puppet is meestal **agent-based**: er moet specifieke software op de beheerde apparaten staan. Niet alle Cisco-apparaten ondersteunen een Puppet-agent.
- Puppet kan ook agentless draaien: een proxy-agent op een externe host maakt via SSH verbinding met de beheerde apparaten en communiceert met ze.
- De Puppet-server heet de "Puppet master".
- Puppet gebruikt een **pull-model**: clients "pullen" configuraties van de Puppet master.
- Clients gebruiken **TCP 8140** om met de Puppet master te communiceren.
- In plaats van YAML gebruikt Puppet een eigen (proprietary) taal voor bestanden.

Tekstbestanden op de Puppet master:

- **Manifest**: definieert de gewenste configuratietoestand van een netwerkapparaat.
- **Templates**: vergelijkbaar met Ansible-templates; worden gebruikt om manifests te genereren.

## Chef

- Chef is een configuration management tool geschreven in Ruby.
- Chef is **agent-based**: er moet specifieke software op de beheerde apparaten staan. Niet alle Cisco-apparaten ondersteunen een Chef-agent.
- Chef gebruikt een **pull-model**.
- De server gebruikt **TCP 10002** om configuraties naar clients te sturen.
- Bestanden gebruiken een DSL (Domain-Specific Language) gebaseerd op Ruby.

Bestanden en begrippen in Chef:

| Begrip | Uitleg |
|--------|--------|
| Resources | De "ingrediënten" in een recipe; configuratie-objecten die Chef beheert |
| Recipes | De "recepten" in een cookbook; beschrijven de logica en acties die op de resources worden uitgevoerd |
| Cookbooks | Een set samenhangende recipes |
| Run-list | Een geordende lijst recipes die worden uitgevoerd om een apparaat naar de gewenste configuratietoestand te brengen |

## Vergelijking (leer deze tabel uit je hoofd)

| Kenmerk | Ansible | Puppet | Chef |
|---------|---------|--------|------|
| Geschreven in | Python | Ruby | Ruby |
| Agent | Agentless | Meestal agent-based (agentless mogelijk via proxy) | Agent-based |
| Model | Push | Pull | Pull |
| Transport / poort | SSH | TCP 8140 | TCP 10002 |
| Bestandstaal | YAML (playbooks, variables), Jinja2 (templates) | Eigen taal | DSL gebaseerd op Ruby |
| Belangrijkste bestanden | Playbook, inventory, templates, variables | Manifest, templates | Resources, recipes, cookbooks, run-list |

## Onthoud

- Configuration drift is het afwijken van de standaardconfiguratie door losse wijzigingen; configuration management tools voorkomen dit.
- Templates plus variabelen leveren complete configuraties op grote schaal.
- Ansible: Python, agentless, push via SSH, YAML-playbooks, Jinja2-templates.
- Puppet: Ruby, meestal agent-based, pull, TCP 8140, manifests, Puppet master.
- Chef: Ruby, agent-based, pull, TCP 10002, recipes, cookbooks, run-list.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 63: Ansible, Puppet en Chef, uitleg](https://www.youtube.com/watch?v=Kog9gHTjALI)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
