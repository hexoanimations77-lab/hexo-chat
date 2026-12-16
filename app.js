const form=document.getElementById('chatForm');
const input=document.getElementById('prompt');
const messagesEl=document.getElementById('messages');
const welcome=document.getElementById('welcome');
const sendBtn=document.getElementById('sendBtn');
const historyEl=document.getElementById('history');
const sidebar=document.getElementById('sidebar');
let chats=[], active=[], busy=false;

function renderMessage(role,content){
  welcome.hidden=true;
  const item=document.createElement('div'); item.className=`message ${role}`;
  const avatar=document.createElement('div'); avatar.className='avatar'; avatar.textContent=role==='user'?'Y':'H';
  const body=document.createElement('div'); body.className='message-body'; body.textContent=content;
  item.append(avatar,body); messagesEl.append(item);
  document.getElementById('chat').scrollTop=document.getElementById('chat').scrollHeight;
  return body;
}
function saveHistory(){
  if(!active.length)return;
  const title=(active.find(m=>m.role==='user')?.content||'New chat').slice(0,38);
  const found=chats.find(c=>c.id===active.id);
  if(found){found.title=title;found.messages=active.slice();}
  else {const id=Date.now();active.id=id;chats.unshift({id,title,messages:active.slice()});}
  historyEl.replaceChildren();
  chats.slice(0,15).forEach(c=>{
    const b=document.createElement('button');b.textContent=c.title;b.onclick=()=>loadChat(c.id);historyEl.append(b);
  });
}
function loadChat(id){
  const c=chats.find(x=>x.id===id);if(!c)return;
  active=c.messages.slice();active.id=id;messagesEl.replaceChildren();welcome.hidden=true;
  active.forEach(m=>renderMessage(m.role,m.content));sidebar.classList.remove('open');
}
function newChat(){active=[];messagesEl.replaceChildren();welcome.hidden=false;input.focus();sidebar.classList.remove('open');}
document.getElementById('newChat').onclick=newChat;
document.getElementById('menuBtn').onclick=()=>sidebar.classList.toggle('open');
document.querySelectorAll('.suggestions button').forEach(b=>b.onclick=()=>{input.value=b.dataset.prompt;form.requestSubmit();});
input.addEventListener('input',()=>{input.style.height='auto';input.style.height=Math.min(input.scrollHeight,180)+'px';});
input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();form.requestSubmit();}});
form.addEventListener('submit',async e=>{
  e.preventDefault();const content=input.value.trim();if(!content||busy)return;
  busy=true;sendBtn.disabled=true;input.value='';input.style.height='auto';
  active.push({role:'user',content});renderMessage('user',content);saveHistory();
  const thinking=renderMessage('assistant','Thinking…');
  try{
    const response=await fetch('/.netlify/functions/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:active})});
    const data=await response.json();
    if(!response.ok)throw new Error(data.error||'Something went wrong.');
    thinking.textContent=data.reply;
    active.push({role:'assistant',content:data.reply});saveHistory();
  }catch(err){thinking.textContent='Error: '+err.message;thinking.parentElement.classList.add('error');}
  finally{busy=false;sendBtn.disabled=false;input.focus();}
});
