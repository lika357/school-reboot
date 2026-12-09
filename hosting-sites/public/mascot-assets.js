// Each key identifies one of the seven supplied models. No geometry changes.
export const mascotKeys=['gray','ginger','gray-glasses','ginger-glasses','gray-hat','ginger-hat','gray-sport'];
export function mascotKey(pet,gear){
 const id=pet==='ginger'?'ginger':'gray';
 if(gear==='hat')return id+'-hat';
 if(id==='ginger')return gear==='scarf'?'ginger':'ginger-glasses';
 if(gear==='glasses')return 'gray-glasses';
 if(gear==='sport')return 'gray-sport';
 return 'gray';
}
export function mascotPortrait(pet,gear){return '/assets/pet-'+mascotKey(pet,gear)+'.webp?v=49';}
export function availableWardrobe(data){
 // The scientist is the free ginger default. Older purchases remain in the profile.
 // Reuse the legacy sweater ID for the classic ginger appearance.
 return (data.itemsCatalog||[]).filter(item=>item.kind==='wardrobe'&&(!item.pet||item.pet===data.pet)&&(data.pet==='ginger'?!['glasses','bag','sport'].includes(item.id):!['scarf','bag'].includes(item.id)));
}
