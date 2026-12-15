export function cleanName(value){
  const words=String(value??'').normalize('NFC').replace(/[\p{Cc}\p{Cf}]/gu,'').trim();
  return Array.from(words).slice(0,20).join('');
}

// These addresses belong to people who already know the General at this point.
// Keep descriptions, stage directions and lines spoken by strangers verbatim.
export function addressGeneral(event, text, name, lang) {
  if(!name||!event.speaker)return text;
  const en=lang==='en';
  if([77,102,157].includes(event.line))return name+(en?', ':'，')+text;
  if(event.line===131)return text.replace(en?'General,':'将军，',()=>name+(en?',':'，'));
  if(event.line===760)return text.replace(en?'I’m the General of Canglan':'我是护国大将军',()=>en?'I’m '+name+', the General of Canglan':'我是护国大将军'+name);
  if(event.speaker==='阿简'&&[773,778,790,818,843,849,854].includes(event.line))
    return text.replace(en?'General':'将军',()=>en?'General '+name:name+'将军');
  if(event.speaker==='赤翎'&&[1715,1734,1746,1752,1877,1902].includes(event.line))
    return en&&event.line===1902?name+', '+text:text.replace(en?/\bBrother\b/i:/哥(?=[，！。…])/,()=>name);
  return text;
}
