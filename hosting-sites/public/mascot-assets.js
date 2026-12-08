// Every key identifies one of the seven exact models supplied for the project.
// Older wardrobe purchases stay valid; base/sweater and lab aliases share assets.
export const mascotKeys=['gray','ginger','gray-glasses','ginger-glasses','gray-hat','ginger-hat','gray-sport'];
export function mascotKey(pet,gear){
 const id=pet==='ginger'?'ginger':'gray';
 if(gear==='hat')return id+'-hat';
 if(gear==='glasses'||gear==='bag'&&id==='ginger')return id+'-glasses';
 if(gear==='sport'&&id==='gray')return 'gray-sport';
 return id;
}
export function mascotPortrait(pet,gear){return '/assets/pet-'+mascotKey(pet,gear)+'.webp?v=49';}
export function availableWardrobe(data){
 // The two supplied sweaters are the default look. No duplicate paid model.
 // Preserve a previously purchased ginger lab alias without charging again.
 const own=data.items||[],legacyLab=data.pet==='ginger'&&own.includes('bag')&&!own.includes('glasses');
 return (data.itemsCatalog||[]).filter(item=>item.kind==='wardrobe'&&(!item.pet||item.pet===data.pet)&&item.id!=='scarf'&&(item.id==='bag'?legacyLab:item.id==='glasses'?!legacyLab:true));
}
