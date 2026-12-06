import { h, btn, download, pickFile, toast, modal } from '../core/ui.js';
import { listFiles } from '../core/store.js';
import { createBackup, parseBackup, restoreBackup, encryptBackup, decryptBackup } from '../core/backup.js';

export async function mount(view) {
  const page=h('div',{class:'page settings-page',style:'max-width:980px;overflow:auto'});
  const summary=h('div',{class:'settings-stats'});
  const result=h('p',{class:'muted',role:'status'},'Your documents are stored locally in this browser or installed app.');
  const askPassword=title=>{const input=h('input',{type:'password',autocomplete:'new-password',placeholder:'Backup password',style:'width:100%'});return modal(title,input,[{label:'Continue',primary:true,value:()=>input.value}]);};
  async function refresh(){
    const files=await listFiles();
    const counts=files.reduce((a,f)=>(a[f.app]=(a[f.app]||0)+1,a),{});
    summary.innerHTML='';
    summary.append(h('div',{class:'card'},h('b',{},String(files.length)),h('small',{},'Saved files')));
    for(const [app,n] of Object.entries(counts))summary.append(h('div',{class:'card'},h('b',{},String(n)),h('small',{},app)));
  }
  const exportAll=async()=>{
    try{const b=await createBackup();const json=(await import('../core/backup.js')).stringifyBackup(b);download('rrr-office-backup-'+new Date().toISOString().slice(0,10)+'.json',json,'application/json');result.textContent='Backup exported. Keep a copy in a safe location.';}
    catch(e){result.textContent='Backup failed: '+e.message;}
  };
  const exportEncrypted=async()=>{
    try{
      const password=await askPassword('Set backup password (minimum 10 characters)');
      if(password===null)return;
      const confirmPassword=await askPassword('Confirm backup password');
      if(password!==confirmPassword)return toast('Passwords do not match');
      const backup=await createBackup();
      const envelope=await encryptBackup(backup,password);
      download('rrr-office-encrypted-backup-'+new Date().toISOString().slice(0,10)+'.rrrbackup',JSON.stringify(envelope),'application/octet-stream');
      result.textContent='Encrypted backup exported. Keep the password separately; it cannot be recovered by RRR Tech Limited.';
    }catch(e){result.textContent='Encrypted backup failed: '+e.message;}
  };
  const importAll=async()=>{
    const f=await pickFile('.json,.rrrbackup','text');if(!f)return;
    try{
      const raw=JSON.parse(f.data);
      let b;
      if(raw?.format==='rrr-office-encrypted-backup'){
        const password=await askPassword('Enter backup password');
        if(password===null)return;
        b=await decryptBackup(raw,password);
      } else b=parseBackup(f.data);
      const count=await restoreBackup(b,{keepBoth:true});
      result.textContent='Restored '+count+' file(s). Existing files were kept; duplicates were imported as separate copies.';
      await refresh();toast('Backup restored');
    } catch(e){result.textContent='Restore stopped: '+e.message;toast(e.message,4000);}
  };
  page.append(h('h1',{},'Workspace & Data Protection'),h('p',{class:'muted'},'Local-first controls for backup, recovery and storage visibility. No cloud upload is performed here.'),
    summary,h('div',{class:'card settings-actions'},h('h2',{},'Backup & restore'),h('p',{},'Export your local RRR Office files into a portable JSON backup, or protect it with AES-GCM encryption and a password. Restore merges files without overwriting existing items.'),btn('Export full backup',exportAll),btn('Export encrypted backup',exportEncrypted),btn('Restore from backup',importAll)),result,
    h('div',{class:'card'},h('h2',{},'Privacy & security'),h('ul',{},h('li',{},'Documents and workbooks are stored in local IndexedDB by default.'),h('li',{},'AI BYOK keys are session-scoped and are not included in backups.'),h('li',{},'Mail composition opens your installed email client; no mailbox password is collected.'),h('li',{},'Calendar, contacts, tasks and notebooks remain local until you export them.'),h('li',{},'Do not import backups from sources you do not trust.'))));
  view.append(page);await refresh();
}
