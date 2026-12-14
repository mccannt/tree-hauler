import profiles from './profiles.json'
import {unzipSync,zipSync,strToU8,strFromU8} from 'fflate'
import {output} from './model'

export {profiles}
export const defaults={standard:'Bambu Lab P1S 0.2 nozzle',mini:'Bambu Lab A1 mini 0.4 nozzle',large:'Bambu Lab H2D 0.4 nozzle'}

// A Bambu project needs a named system profile to resolve the palette on open.
// No user preset files, machine commands or user profile contents are included.
export function colorProject(model,machine=defaults.standard,process){
 const [filament,area,height,choices]=profiles[machine]
 process=process||choices[0]
 if(!choices.includes(process))throw Error('Select a compatible system process.')
 const [width,depth]=area[2].split('x').map(Number)
 if(model.width>width||model.height>depth)throw Error('The ornament exceeds this printer’s bed. Choose a larger printer or reduce the size.')
 const nozzle=machine.split(' ').at(-2)
 const palette=model.palette
 const settings={
  name:'project_settings',from:'project',version:'02.00.00.00',
  printer_settings_id:machine,print_settings_id:process,
  printer_model:machine.split(' ').slice(0,-2).join(' '),printer_variant:nozzle,
  printable_area:area,printable_height:height,nozzle_diameter:[nozzle],layer_height:process.split('mm')[0],
  different_settings_to_system:Array(palette.length+2).fill(''),
  filament_self_index:palette.map((_,i)=>String(i+1)),
  filament_extruder_variant:palette.map(()=>'Direct Drive Standard'),
  filament_colour:palette,filament_settings_id:palette.map(()=>filament),
  filament_ids:palette.map(()=>'GFA00'),filament_type:palette.map(()=>'PLA'),
  filament_map:palette.map(()=>'1'),filament_is_support:palette.map(()=>'0'),
  filament_soluble:palette.map(()=>'0'),filament_diameter:palette.map(()=>'1.75')
 }
 const files=unzipSync(output(model,false))
 const modelPath='3D/3dmodel.model',configPath='Metadata/model_settings.config'
 files[modelPath]=strToU8(strFromU8(files[modelPath])
  .replace('<model unit=', '<model xmlns:BambuStudio="http://schemas.bambulab.com/package/2021" unit=')
  .replace('name="Application">Tree Hauler</metadata>','name="Application">BambuStudio-02.00.00.00</metadata><metadata name="BambuStudio:3mfVersion">1</metadata>')
  .replace(/<item objectid="10" transform="[^"]+"/,'<item objectid="10" transform="1 0 0 0 1 0 0 0 1 '+width/2+' '+(depth/2-model.cy)+' 0"'))
 files['Metadata/project_settings.config']=strToU8(JSON.stringify(settings))
 let plate='<plate><metadata key="plater_id" value="1"/><metadata key="locked" value="false"/>'
 for(const [key,name] of Object.entries({thumbnail_file:'plate_1',thumbnail_no_light_file:'plate_no_light_1',top_file:'top_1',pick_file:'pick_1'})){
  let path='Metadata/'+name+'.png'
  files[path]=files['Metadata/thumbnail.png']
  plate+='<metadata key="'+key+'" value="'+path+'"/>'
 }
 plate+='<model_instance><metadata key="object_id" value="10"/><metadata key="instance_id" value="0"/><metadata key="identify_id" value="1"/></model_instance></plate>'
 files[configPath]=strToU8(strFromU8(files[configPath]).replace('</config>',plate+'</config>'))
 return zipSync(files)
}
