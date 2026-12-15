import {itemNames} from './direction.js';

export function inventoryIcon(key, count, lang){
  const node=document.createElement('span');
  node.className='inventory-icon';
  const label=itemNames[key][lang==='en'?1:0];
  node.title=label;node.setAttribute('role','img');
  node.setAttribute('aria-label',label+' × '+count);
  const img=new Image();img.alt='';img.width=42;img.height=42;
  img.src=new URL('./items/'+key+'.webp',import.meta.url).href;
  const amount=document.createElement('b');amount.textContent='×'+count;
  node.append(img,amount);return node;
}
