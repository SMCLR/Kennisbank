---
id: oefen-virt-vmware-template-uitrollen
title: Oefenopdracht: Een VM-template maken en daaruit een nieuwe VM uitrollen
category: oefenopdrachten
subcategory: Hypervisor en VM's
description: Oefen het omzetten van een voorbereide VM naar een template en het uitrollen van een nieuwe server met eigen naam en aanpassingen.
kind: template
platform: VMware vSphere
difficulty: gemiddeld
tech: [VMware vSphere, PowerCLI]
tags: [oefenopdracht, oefening, template, vSphere, PowerCLI, uitrollen, klonen, sjabloon]
labs: [VMware vCenter Server, ESXi host met datastore, PowerCLI, Voorbereide VM zonder gebruikersdata]
wp: [B1-K1-W1]
status: unverified
---
## Doel
Je leert een standaard-VM vastleggen als template, zodat je snel gelijke servers uitrolt. Een template voorkomt handwerk en verschillen tussen servers.

## De opdracht
1. Zorg dat de bron-VM is bijgewerkt, uitgeschakeld en geen persoonlijke gegevens bevat. Noteer de naam, bijvoorbeeld basis-w2022.
2. Maak van de VM een template met New-Template en plaats die in een map voor templates.
3. Rol uit de template een nieuwe VM uit met de naam oefen-srv01, op een gekozen host en datastore.
4. Start de nieuwe VM, controleer dat de naam en het IP-adres uniek zijn en pas ze zo nodig aan.
5. Noteer welke instellingen je na het uitrollen nog zelf moest wijzigen.

Vlag: change (maakt nieuwe objecten aan, alleen in de oefenomgeving).

```powershell
New-Template -VM (Get-VM basis-w2022) -Name tpl-w2022 -Location (Get-Folder Templates)
New-VM -Name oefen-srv01 -Template (Get-Template tpl-w2022) -VMHost (Get-VMHost esx01.lab.local) -Datastore (Get-Datastore ds-oefen)
Get-VM oefen-srv01 | Select-Object Name, PowerState, NumCpu, MemoryGB
```

## Beoordelingscriteria
- De template staat in de inventaris en de bron-VM is correct omgezet.
- De nieuwe VM draait op de gekozen host en datastore.
- Naam en netwerkinstellingen verschillen van de bron-VM.

## Verwachte uitkomst
Je hebt een herbruikbare template en een draaiende server die daaruit is uitgerold, met een lijst van wat je na het uitrollen nog moest aanpassen.

## Controle achteraf
Controleer dat de bron-VM niet per ongeluk is gestart en dat de template niet meer als VM in de lijst staat. Rol een tweede VM uit en vergelijk of beide gelijk beginnen maar een eigen naam hebben.

---
id: oefen-virt-hyperv-integratieservices
title: Oefenopdracht: Integratieservices van Hyper-V-VM's controleren en aanpassen
category: oefenopdrachten
subcategory: Hypervisor en VM's
description: Oefen het bekijken van de integratieservices per VM en het uitleggen van het nut van tijdsynchronisatie en heartbeat.
kind: template
platform: Hyper-V
difficulty: beginner
tech: [Hyper-V, PowerShell]
tags: [oefenopdracht, oefening, Hyper-V, integratieservices, heartbeat, tijdsynchronisatie, sjabloon]
labs: [Hyper-V host, PowerShell als beheerder, Minstens een draaiende VM]
wp: [B1-K1-W2]
status: unverified
---
## Doel
Je leert welke integratieservices een Hyper-V-VM gebruikt om met de host samen te werken. Je legt uit waarom tijdsynchronisatie en heartbeat belangrijk zijn.

## De opdracht
1. Toon voor een draaiende VM alle integratieservices met hun status.
2. Controleer of Time Synchronization en Heartbeat zijn ingeschakeld.
3. Bekijk de heartbeat-status van alle VM's met Get-VM.
4. Schakel in de oefen-VM de service Guest Service Interface in en noteer wat die mogelijk maakt.
5. Leg in drie zinnen uit wat er gebeurt als de tijd van een lid-server afwijkt van die van de domeincontroller.

Vlag: change (alleen de stap met Enable-VMIntegrationService wijzigt iets, doe dat op de oefen-VM).

```powershell
Get-VMIntegrationService -VMName oefen-vm01
Get-VM | Select-Object Name, State, Heartbeat
Enable-VMIntegrationService -VMName oefen-vm01 -Name "Guest Service Interface"
```

## Beoordelingscriteria
- Alle integratieservices van de VM zijn benoemd met hun status.
- Het nut van Heartbeat en Time Synchronization is juist uitgelegd.
- De wijziging is alleen op de oefen-VM gedaan en genoteerd.

## Verwachte uitkomst
Je hebt een overzicht van de integratieservices, weet welke ingeschakeld horen te zijn en kunt uitleggen wat een ontbrekende heartbeat betekent voor het beheer van een VM.

## Controle achteraf
Voer Get-VMIntegrationService opnieuw uit en controleer dat alleen de bedoelde service is gewijzigd. Zet de service terug als de VM in productie gebruikt wordt.

---
id: oefen-virt-kvm-virt-install
title: Oefenopdracht: Een nieuwe VM installeren op KVM met virt-install
category: oefenopdrachten
subcategory: Hypervisor en VM's
description: Oefen het aanmaken van een VM met vaste CPU, geheugen, schijf en netwerk vanaf de opdrachtregel van een KVM-host.
kind: template
platform: Linux KVM
difficulty: gemiddeld
tech: [KVM, libvirt, virt-install]
tags: [oefenopdracht, oefening, KVM, virt-install, libvirt, virsh, installatie, sjabloon]
labs: [Linux KVM-host met libvirt, ISO-bestand van een Linux-distributie, Rechten om libvirt te beheren]
wp: [B1-K1-W1]
status: unverified
---
## Doel
Je maakt een VM aan zonder grafische beheertool en legt de gekozen resources vast. Zo kun je installaties herhalen en documenteren.

## De opdracht
1. Plaats het ISO-bestand in /var/lib/libvirt/images en controleer dat het leesbaar is.
2. Maak de VM oefen-kvm01 aan met 2 vCPU's, 2048 MB geheugen en een schijf van 20 GB.
3. Koppel de VM aan het standaard virtuele netwerk van libvirt.
4. Doorloop de installatie via de grafische console of een VNC-client.
5. Controleer met virsh de status en de resources van de nieuwe VM.

Vlag: change (maakt een nieuwe VM en schijf aan).

```bash
sudo virt-install --name oefen-kvm01 --vcpus 2 --memory 2048 \
  --disk path=/var/lib/libvirt/images/oefen-kvm01.qcow2,size=20,format=qcow2 \
  --cdrom /var/lib/libvirt/images/installatie.iso \
  --network network=default --os-variant generic --graphics vnc

virsh list --all
virsh dominfo oefen-kvm01
virsh domblklist oefen-kvm01
```

## Beoordelingscriteria
- De VM heeft het gevraagde aantal vCPU's, geheugen en schijfgrootte.
- De schijf is een qcow2-bestand op de juiste plaats.
- De VM zit op het virtuele netwerk default.

## Verwachte uitkomst
De VM staat in de lijst van virsh met de status running of, na de installatie, shut off. De commandoregel is vastgelegd zodat een collega dezelfde VM kan maken.

## Controle achteraf
Controleer met virsh domblklist dat de ISO na de installatie is losgekoppeld en dat de VM zonder installatiemedium start.

---
id: oefen-virt-kvm-qcow2-vergroten
title: Oefenopdracht: Een qcow2-schijf vergroten en de partitie in de VM uitbreiden
category: oefenopdrachten
subcategory: Opslag en snapshots
description: Oefen het vergroten van een qcow2-schijf en het uitbreiden van de partitie en het bestandssysteem binnen de gast.
kind: template
platform: Linux KVM
difficulty: gevorderd
tech: [KVM, qemu-img, libvirt, Linux]
tags: [oefenopdracht, oefening, qcow2, qemu-img, virsh, growpart, resize2fs, schijf vergroten, sjabloon]
labs: [Linux KVM-host, Linux-VM met ext4 op een qcow2-schijf, Back-up of kopie van de schijf]
wp: [B1-K1-W2]
status: unverified
---
## Doel
Je leert dat een schijf vergroten in twee lagen gebeurt: eerst de virtuele schijf op de host, daarna de partitie en het bestandssysteem in de gast. Alleen de eerste stap is niet genoeg.

## De opdracht
1. Maak een kopie van de schijf als terugvalpunt en noteer de huidige grootte met qemu-img info.
2. Zet de VM uit en vergroot de schijf met 10 GB.
3. Start de VM en controleer met lsblk dat de schijf groter is, terwijl de partitie nog de oude grootte heeft.
4. Vergroot de partitie en daarna het bestandssysteem.
5. Controleer de nieuwe ruimte met df.

Vlag: change en admin (wijzigt de schijf, alleen op de oefen-VM).

```bash
# Op de host
sudo virsh shutdown oefen-kvm01
sudo qemu-img info /var/lib/libvirt/images/oefen-kvm01.qcow2
sudo qemu-img resize /var/lib/libvirt/images/oefen-kvm01.qcow2 +10G

# In de gast (ext4 op /dev/vda1, pakket cloud-guest-utils nodig)
lsblk
sudo growpart /dev/vda 1
sudo resize2fs /dev/vda1
df -h /
```

Gebruik bij XFS in plaats van resize2fs het commando xfs_growfs /.

## Beoordelingscriteria
- Er was een kopie voordat de schijf werd vergroot.
- De virtuele schijf, partitie en het bestandssysteem zijn alle drie groter.
- De VM start nog zonder fouten.

## Verwachte uitkomst
df toont ongeveer 10 GB extra ruimte op het bestandssysteem, zonder dat gegevens verloren zijn gegaan.

## Controle achteraf
Vergelijk de uitvoer van qemu-img info voor en na de wijziging en verwijder de kopie pas als de VM een dag goed heeft gedraaid.

---
id: oefen-virt-vmware-datastore-ruimte
title: Oefenopdracht: Vrije ruimte op datastores controleren en vergeten snapshots opsporen
category: oefenopdrachten
subcategory: Opslag en snapshots
description: Oefen het opsporen van datastores met weinig vrije ruimte en snapshots ouder dan een week, met een onderbouwd advies.
kind: template
platform: VMware vSphere
difficulty: gemiddeld
tech: [VMware vSphere, PowerCLI]
tags: [oefenopdracht, oefening, datastore, snapshot, PowerCLI, capaciteit, opruimen, sjabloon]
labs: [VMware vCenter Server, PowerCLI, Datastores met meerdere VM's]
wp: [B1-K3-W1]
status: unverified
---
## Doel
Je leert datastores bewaken en vergeten snapshots vinden. Oude snapshots groeien door en kunnen een datastore laten volstromen.

## De opdracht
1. Maak een overzicht van alle datastores met capaciteit, vrije ruimte en het percentage vrij.
2. Markeer datastores met minder dan 20 procent vrije ruimte.
3. Zoek alle snapshots die ouder zijn dan zeven dagen en noteer VM, naam, datum en grootte.
4. Schrijf een advies per snapshot: verwijderen, bewaren of eerst navragen bij de eigenaar.
5. Verwijder zelf niets, het advies is het resultaat.

Vlag: safe (alleen lezen).

```powershell
Get-Datastore | Select-Object Name, CapacityGB, FreeSpaceGB,
  @{N='VrijPercentage';E={[math]::Round($_.FreeSpaceGB / $_.CapacityGB * 100)}} |
  Sort-Object VrijPercentage

Get-VM | Get-Snapshot |
  Where-Object { $_.Created -lt (Get-Date).AddDays(-7) } |
  Select-Object VM, Name, Created, SizeGB
```

## Beoordelingscriteria
- Alle datastores staan in het overzicht met een juist percentage.
- De lijst met oude snapshots is volledig.
- Het advies noemt per snapshot een reden.

## Verwachte uitkomst
Een rapport met de krapste datastores en een lijst van snapshots die opgeruimd kunnen worden, met een voorstel voor wie wat beslist.

## Controle achteraf
Controleer steekproefsgewijs in de vSphere Client of de getoonde snapshots en vrije ruimte overeenkomen met het rapport.

---
id: oefen-virt-hyperv-replica-testfailover
title: Oefenopdracht: Hyper-V Replica instellen en een testfailover uitvoeren
category: oefenopdrachten
subcategory: Back-up en herstel
description: Oefen het repliceren van een VM naar een tweede host en het controleren van de replica met een testfailover.
kind: template
platform: Hyper-V
difficulty: gevorderd
tech: [Hyper-V, Hyper-V Replica, PowerShell]
tags: [oefenopdracht, oefening, Hyper-V Replica, replicatie, testfailover, herstel, sjabloon]
labs: [Twee Hyper-V hosts in hetzelfde domein, Oefen-VM op de eerste host, PowerShell als beheerder]
wp: [B1-K3-W2]
status: unverified
---
## Doel
Je leert een VM herhaaldelijk naar een tweede host kopiëren en te bewijzen dat die kopie bruikbaar is, zonder de productie-VM te raken.

## De opdracht
1. Zet op de replica-host replicatie aan met Kerberos-authenticatie en kies een opslaglocatie.
2. Schakel op de replica-host de firewallregel voor het Hyper-V Replica HTTP-luisterpunt in.
3. Schakel op de primaire host replicatie in voor oefen-vm01 en start de eerste synchronisatie.
4. Wacht tot de replicatiestatus gezond is.
5. Voer een testfailover uit op de replica-host, controleer dat de test-VM start en verwijder de test-VM daarna weer.

Vlag: change en admin (wijzigt instellingen op twee hosts, alleen in de oefenomgeving).

```powershell
# Op de replica-host
Set-VMReplicationServer -ReplicationEnabled $true -AllowedAuthenticationType Kerberos `
  -ReplicationAllowedFromAnyServer $true -DefaultStorageLocation D:\Replica
Enable-NetFirewallRule -DisplayName "Hyper-V Replica HTTP Listener (TCP-In)"

# Op de primaire host
Enable-VMReplication -VMName oefen-vm01 -ReplicaServerName hv02.lab.local `
  -ReplicaServerPort 80 -AuthenticationType Kerberos
Start-VMInitialReplication -VMName oefen-vm01
Get-VMReplication -VMName oefen-vm01

# Op de replica-host
Start-VMFailover -VMName oefen-vm01 -AsTest
Stop-VMFailover -VMName oefen-vm01
```

## Beoordelingscriteria
- Replicatie staat aan en de status is Normal.
- De testfailover is gestart zonder de primaire VM te stoppen.
- De test-VM is na afloop opgeruimd.

## Verwachte uitkomst
De replica is aantoonbaar werkend en je hebt vastgelegd hoe lang de eerste synchronisatie duurde.

## Controle achteraf
Controleer dat de primaire VM ongestoord draait en dat Get-VMReplication geen waarschuwingen meer toont.

---
id: oefen-virt-proxmox-vm-aanmaken
title: Oefenopdracht: Een VM aanmaken en starten in Proxmox VE
category: oefenopdrachten
subcategory: Hypervisor en VM's
description: Oefen het aanmaken van een VM via de webinterface met een ISO en het controleren van console en resources.
kind: template
platform: Proxmox VE
difficulty: beginner
tech: [Proxmox VE]
tags: [oefenopdracht, oefening, Proxmox, VM aanmaken, ISO, console, resources, sjabloon]
labs: [Proxmox VE-host, Toegang tot de webinterface, ISO-bestand van een besturingssysteem]
wp: [B1-K1-W1]
status: unverified
---
## Doel
Je maakt je eerste VM in Proxmox VE en leert welke keuzes in de wizard invloed hebben op prestaties en beheer.

## De opdracht
1. Upload het ISO-bestand naar een opslag die ISO-images bevat, via het onderdeel ISO Images van die opslag.
2. Kies rechtsboven Create VM en geef de VM een naam en een VM ID.
3. Selecteer in het tabblad OS het ISO-bestand en het juiste type gastbesturingssysteem.
4. Stel 2 cores, 2048 MiB geheugen, een schijf van 20 GiB en de standaard netwerkbridge in.
5. Rond de wizard af, start de VM en open de console.
6. Controleer in het tabblad Summary het gebruik van CPU en geheugen.

Vlag: change (maakt een nieuwe VM aan).

Optioneel kun je de configuratie ook in een shell op de host bekijken:

```bash
qm list
qm status 100
qm config 100
```

Gebruik het VM ID dat je zelf hebt gekozen in plaats van 100.

## Beoordelingscriteria
- De VM heeft de gevraagde resources.
- De installatie start vanaf de ISO en de console werkt.
- Je kunt in de Summary de resourcegebruik aanwijzen.

## Verwachte uitkomst
Een draaiende VM met een zichtbare console en een overzicht van de ingestelde resources.

## Controle achteraf
Controleer dat het netwerkapparaat aan de juiste bridge hangt en haal de ISO uit het virtuele station zodra de installatie klaar is.

---
id: oefen-wsrv-ad-computer-domein-koppelen
title: Oefenopdracht: Een client aan het domein toevoegen en in de juiste OU plaatsen
category: oefenopdrachten
subcategory: Active Directory
description: Oefen het toevoegen van een werkstation aan het domein en het verplaatsen van het computerobject naar de juiste OU.
kind: template
platform: Windows Server 2019/2022
difficulty: beginner
tech: [Active Directory, PowerShell, Windows]
tags: [oefenopdracht, oefening, domein, Add-Computer, computerobject, OU, active directory, sjabloon]
labs: [Domeincontroller, Windows-client in hetzelfde netwerk, Domeinaccount met rechten om computers toe te voegen, OU voor werkstations]
wp: [B1-K1-W3]
status: unverified
---
## Doel
Je leert een client aan het domein koppelen en zorgt dat het computerobject in de juiste OU staat, zodat de juiste groepsbeleidsregels gelden.

## De opdracht
1. Controleer op de client dat de DNS-server naar de domeincontroller wijst en dat de domeinnaam te bereiken is.
2. Voeg de client toe aan het domein met Add-Computer en start opnieuw op.
3. Zoek op de domeincontroller het computerobject. Het staat standaard in de container Computers.
4. Verplaats het object naar de OU voor werkstations.
5. Meld je aan met een domeinaccount en controleer het domein van de client.

Vlag: change en admin (wijzigt het domein, alleen in de oefenomgeving).

```powershell
# Op de client, de wachtwoordvraag volgt vanzelf
Add-Computer -DomainName lab.local -Credential lab\beheerder -Restart

# Op de domeincontroller
Get-ADComputer -Identity PC-OEFEN01
Move-ADObject -Identity (Get-ADComputer PC-OEFEN01).DistinguishedName `
  -TargetPath "OU=Werkstations,DC=lab,DC=local"
(Get-ADComputer PC-OEFEN01).DistinguishedName
```

## Beoordelingscriteria
- De client is lid van het domein en een domeinaccount kan zich aanmelden.
- Het computerobject staat in de OU Werkstations.
- Je kunt uitleggen waarom de standaardcontainer geen groepsbeleid kan krijgen.

## Verwachte uitkomst
De client staat in het domein en in de juiste OU. Na een herstart past het groepsbeleid van die OU toe.

## Controle achteraf
Voer gpresult /r uit op de client en controleer dat de verwachte beleidsobjecten van de OU worden toegepast.

---
id: oefen-wsrv-ad-inactieve-accounts
title: Oefenopdracht: Inactieve gebruikers- en computeraccounts opsporen en uitschakelen
category: oefenopdrachten
subcategory: Active Directory
description: Oefen het opsporen van accounts op basis van de laatste aanmelding en het uitschakelen volgens een vaste procedure.
kind: template
platform: Windows Server 2019/2022
difficulty: gemiddeld
tech: [Active Directory, PowerShell]
tags: [oefenopdracht, oefening, inactieve accounts, Search-ADAccount, Disable-ADAccount, opschonen, sjabloon]
labs: [Domeincontroller, PowerShell met ActiveDirectory-module, OU voor uitgeschakelde accounts, Testaccounts]
wp: [B1-K3-W1]
status: unverified
---
## Doel
Je leert ongebruikte accounts vinden en veilig uitschakelen. Inactieve accounts zijn een beveiligingsrisico, maar verwijderen zonder procedure kan schade geven.

## De opdracht
1. Maak een lijst van gebruikersaccounts die 90 dagen niet zijn gebruikt en een aparte lijst voor computeraccounts.
2. Sla de lijsten op als CSV-bestand als bewijs.
3. Controleer handmatig een paar accounts, bijvoorbeeld serviceaccounts of accounts van langdurig zieken, die niet uitgeschakeld mogen worden.
4. Test eerst met -WhatIf en schakel daarna alleen de testaccounts uit.
5. Zet een notitie met de datum in de beschrijving en verplaats het account naar de OU voor uitgeschakelde accounts.

Let op: de laatste aanmelding wordt niet direct tussen domeincontrollers gesynchroniseerd, dus de gegevens kunnen tot ongeveer twee weken afwijken.

Vlag: change en admin (wijzigt de accountstatus, alleen op testaccounts).

```powershell
Search-ADAccount -AccountInactive -TimeSpan 90.00:00:00 -UsersOnly |
  Select-Object Name, SamAccountName, LastLogonDate |
  Export-Csv .\inactief-gebruikers.csv -NoTypeInformation
Search-ADAccount -AccountInactive -TimeSpan 90.00:00:00 -ComputersOnly |
  Select-Object Name, LastLogonDate

Disable-ADAccount -Identity testgebruiker01 -WhatIf
Disable-ADAccount -Identity testgebruiker01
Set-ADUser testgebruiker01 -Description "Uitgeschakeld 2026-12 wegens inactiviteit"
```

## Beoordelingscriteria
- De lijsten zijn volledig en als bewijs bewaard.
- Uitzonderingen zijn onderbouwd.
- Alleen de afgesproken testaccounts zijn uitgeschakeld.

## Verwachte uitkomst
Een CSV-overzicht, een beschreven procedure en uitgeschakelde testaccounts met een datumnotitie.

## Controle achteraf
Controleer met Get-ADUser -Properties Enabled dat de accounts echt uitgeschakeld zijn en dat er geen serviceaccounts tussen zitten.

---
id: oefen-wsrv-ad-prullenbak-herstel
title: Oefenopdracht: Een verwijderde gebruiker terugzetten met de AD-prullenbak
category: oefenopdrachten
subcategory: Back-up en herstel
description: Oefen het activeren van de AD-prullenbak, het verwijderen van een testaccount en het herstellen inclusief groepslidmaatschappen.
kind: template
platform: Windows Server 2019/2022
difficulty: gemiddeld
tech: [Active Directory, PowerShell]
tags: [oefenopdracht, oefening, prullenbak, Recycle Bin, Restore-ADObject, herstel, groepslidmaatschap, sjabloon]
labs: [Domeincontroller in een testomgeving, Forest functional level Windows Server 2008 R2 of hoger, Testgebruiker met groepslidmaatschappen]
wp: [B1-K3-W2]
status: unverified
---
## Doel
Je leert een per ongeluk verwijderd account snel terugzetten, met behoud van de groepslidmaatschappen.

Waarschuwing: het activeren van de prullenbak kan niet ongedaan worden gemaakt. Doe dit alleen in de testomgeving.

## De opdracht
1. Controleer of de prullenbak al actief is.
2. Activeer de prullenbak voor het forest (alleen in de testomgeving).
3. Maak een testgebruiker aan, voeg die toe aan twee groepen en noteer de lidmaatschappen.
4. Verwijder de testgebruiker.
5. Zoek het verwijderde object en zet het terug.
6. Controleer of de groepslidmaatschappen er weer zijn.

Vlag: change en admin (activeert een forestfunctie en verwijdert een testaccount).

```powershell
Get-ADOptionalFeature -Filter 'Name -like "Recycle Bin*"' | Select-Object Name, EnabledScopes
Enable-ADOptionalFeature -Identity 'Recycle Bin Feature' -Scope ForestOrConfigurationSet `
  -Target lab.local

Get-ADPrincipalGroupMembership prullen01 | Select-Object Name
Remove-ADUser -Identity prullen01 -Confirm:$false

Get-ADObject -Filter 'SamAccountName -eq "prullen01"' -IncludeDeletedObjects |
  Restore-ADObject
Get-ADPrincipalGroupMembership prullen01 | Select-Object Name
```

## Beoordelingscriteria
- De prullenbak is actief en dit is vastgesteld met een commando.
- Het account is teruggezet met dezelfde SID en dezelfde groepen.
- De genoteerde lidmaatschappen komen overeen met de situatie na herstel.

## Verwachte uitkomst
De gebruiker staat weer in de oorspronkelijke OU met alle groepslidmaatschappen. Je kunt uitleggen dat herstel alleen kan binnen de bewaartermijn van verwijderde objecten.

## Controle achteraf
Meld je aan met het herstelde account en controleer dat het wachtwoord, de OU en de groepen kloppen.
