const D=require("better-sqlite3");
const fs=require("fs");
const db=new D("/data/sanad.db");
const oldU=db.prepare("SELECT id,email FROM users WHERE email=?").get("demo@trugraph.io");
const newU=db.prepare("SELECT id,email FROM users WHERE email=?").get("manal-classroom@example.com");
const course=db.prepare("SELECT id,user_id,title,status FROM courses WHERE id=2").get();
const designs=db.prepare("SELECT DISTINCT d.id,d.name,d.user_id,d.logo_id,d.signature_id,d.background_id FROM designs d JOIN templates t ON t.design_id=d.id WHERE t.course_id=2").all();
const certs=db.prepare("SELECT code,status FROM certificates WHERE course_id=2 AND code IS NOT NULL ORDER BY id").all();
console.log("BEFORE",JSON.stringify({oldU,newU,course,designs,certCount:certs.length,codes:certs.map(c=>c.code)}));
if(!oldU||!newU){console.log("ABORT: user missing");process.exit(0);}
if(!course){console.log("ABORT: course 2 missing");process.exit(0);}
if(course.user_id===newU.id){console.log("ALREADY MOVED");process.exit(0);}
if(course.user_id!==oldU.id){console.log("ABORT: course owner is not the demo account");process.exit(0);}
if(designs.length!==1){console.log("ABORT: expected exactly 1 linked design, got "+designs.length);process.exit(0);}
const d=designs[0];
fs.copyFileSync("/data/sanad.db","/data/sanad-pre-manal-move-20261128.db");
console.log("BACKUP DONE /data/sanad-pre-manal-move-20261128.db");
const tx=db.transaction(()=>{
  db.prepare("UPDATE courses SET user_id=? WHERE id=2").run(newU.id);
  db.prepare("UPDATE designs SET user_id=? WHERE id=?").run(newU.id,d.id);
  for(const a of [d.logo_id,d.signature_id,d.background_id].filter(x=>x)){db.prepare("UPDATE assets SET user_id=? WHERE id=?").run(newU.id,a);}
});
tx();
const after=db.prepare("SELECT id,user_id,title,status FROM courses WHERE id=2").get();
const afterD=db.prepare("SELECT id,user_id FROM designs WHERE id=?").get(d.id);
const afterC=db.prepare("SELECT code,status FROM certificates WHERE course_id=2 AND code IS NOT NULL ORDER BY id").all();
console.log("AFTER",JSON.stringify({course:after,design:afterD,certCount:afterC.length,codes:afterC.map(c=>c.code)}));