/**
 * INTIDO: prepara una BD desechable con casos a un paso de evidenciar las reglas.
 * Elimina y reconstruye datos SOLO si todas las cuentas corresponden a los usuarios de presentación.
 * Requiere INTIDO_DEMO_SEED=YES. Contraseña desechable por defecto: Demo1234.
 */
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();
const pwd=process.env.INTIDO_DEMO_PASSWORD || "Demo1234";
const m=(offset,day=7)=>{const d=new Date();return new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+offset,day,12));};
const pic=(s,n=1)=>Array.from({length:n},(_,i)=>"https://placehold.co/800x520/png?text="+encodeURIComponent(s+" "+(i+1)));
async function main(){
 if(process.env.INTIDO_DEMO_SEED!=="YES"||pwd.length<8) throw Error("Requiere INTIDO_DEMO_SEED=YES y contraseña de 8+ caracteres.");
 const accounts = ["admin","ana","luis","carlos","maria","pedro","sofia","valeria","mateo","inicial","bloqueado"];
 const emails = accounts.flatMap(name => [name + "@utp.edu.pe", "d-" + name + "@utp.edu.pe"]);
 const other = await db.usuario.count({where:{correo:{notIn:emails}}});
 if(other) throw Error("ABORTADO: "+other+" usuarios NO demo. Crear una BD exclusiva de ensayo.");
 // PRECAUCIÓN: reinicia solo la base confirmada como exclusiva de usuarios demo.
 for(const model of ["mensaje","conversacion","intercambio","solicitudIntercambio","productoAtributo","productoImagen","producto","usuario"]) await db[model].deleteMany();
 const sedes={}, cats={};
 for(const name of ["Lima Centro","Lima Norte"])sedes[name]=await db.sede.upsert({where:{nombre:name},update:{estaActivo:true},create:{nombre:name,direccion:"Lima, Perú",estaActivo:true}});
 for(const [nombre,descripcion] of [["Libros","Libros y material académico"],["Accesorios","Mochilas y artículos personales"],["Electrónica","Dispositivos electrónicos"],["Tecnología","Artículos tecnológicos"]])
 cats[nombre]=await db.categoria.upsert({where:{nombre},update:{descripcion,estaActivo:true},create:{nombre,descripcion,estaActivo:true}});
 const hash=await bcrypt.hash(pwd,12),U={},P={},Q={};
 const people=[
 ["admin","Admin","Demo","Lima Centro","ADMINISTRADOR",true],
 ["ana","Ana","Torres","Lima Centro","USUARIO",true],
 ["luis","Luis","Ramos","Lima Norte","USUARIO",true],
 ["carlos","Carlos","Paredes","Lima Centro","USUARIO",true],
 ["maria","María","López","Lima Centro","USUARIO",true],
 ["pedro","Pedro","García","Lima Norte","USUARIO",true],
 ["sofia","Sofía","Vega","Lima Norte","USUARIO",true],
 ["valeria","Valeria","Flores","Lima Centro","USUARIO",true],
 ["mateo","Mateo","Silva","Lima Norte","USUARIO",true],
 ["inicial","Elena","Inicial","Lima Centro","USUARIO",true],
 ["bloqueado","Cuenta","Inactiva","Lima Centro","USUARIO",false]];
 for(const [key,nombres,apellidos,sede,rol,estaActivo] of people)
  U[key]=await db.usuario.create({data:{correo:key+"@utp.edu.pe",nombres,apellidos,sedeId:sedes[sede].id,contrasenaHash:hash,rol,estaActivo}});
 async function prod(key,owner,category,title,opts={}){
  P[key]=await db.producto.create({data:{usuarioId:U[owner].id,sedeId:U[owner].sedeId,categoriaId:cats[category].id,
   titulo:"[ENSAYO] "+title,descripcion:"Publicación de ensayo INTIDO: "+title+". Artículo no real.",
   estado:opts.state||"DISPONIBLE",soloMismaCategoria:!!opts.only,creadoEn:opts.date||m(0),
   imagenes:{create:pic(title,opts.photos||(category==="Electrónica"?3:1)).map((url,i)=>({url,orden:i+1}))},
   atributos:{create:[{nombre:"Condición",valor:"Demostración"}]}}});return P[key];
 }
 async function req(key,user,target,offer,opts={}){
  Q[key]=await db.solicitudIntercambio.create({data:{usuarioSolicitanteId:U[user].id,
   productoSolicitadoId:P[target].id,productoOfrecidoId:P[offer].id,estado:opts.estado||"PENDIENTE",
   prioridad:U[user].sedeId===P[target].sedeId?"CERCANA":"NORMAL",creadoEn:opts.date||m(0,8)}});
  return Q[key];
 }
 // RN01: Luis NORMAL llegó antes que Ana CERCANA.
 await prod("rn01","carlos","Libros","RN01 Libro de lógica");
 await prod("lu1","luis","Accesorios","RN01 Mochila Luis");
 await prod("an1","ana","Accesorios","RN01 Cuaderno Ana");
 await req("rn01-normal","luis","rn01","lu1",{date:m(0,3)});
 // Ana enviará la solicitud CERCANA desde la interfaz durante la exposición.
 // RN02: NORMAL con 2 pendientes y ALTA con 3.
 await prod("alta","carlos","Electrónica","RN02 Calculadora científica");
 await prod("an2","ana","Libros","RN02 Álgebra Ana");
 await prod("pe2","pedro","Libros","RN02 Libro Pedro");
 await prod("so2","sofia","Accesorios","RN02 Mochila Sofía");
 await req("alto-a","ana","alta","an2");
 await req("alto-p","pedro","alta","pe2");
 // Sofía enviará la tercera solicitud: el backend actualizará la demanda a ALTA.
 await prod("normal","valeria","Libros","RN02 Manual demanda normal");
 await prod("lu2","luis","Libros","RN02 Manual Luis");
 await prod("ma2","mateo","Accesorios","RN02 Estuche Mateo");
 await req("normal-l","luis","normal","lu2");
 await req("normal-m","mateo","normal","ma2");
 // RN03: tres finalizados (mes actual y los dos anteriores) de María.
 for(let i=0;i<3;i++){
  const date=m(-2+i,7);
  await prod("hist-t"+i,"carlos","Libros","Métricas intercambio histórico "+(i+1),{state:"INTERCAMBIADO",date});
  await prod("hist-o"+i,"maria","Accesorios","Métricas oferta histórica "+(i+1),{state:"INTERCAMBIADO",date});
  const r=await req("hist-r"+i,"maria","hist-t"+i,"hist-o"+i,{estado:"ACEPTADA",date});
  await db.intercambio.create({data:{solicitudIntercambioId:r.id,propietarioId:U.carlos.id,solicitanteId:U.maria.id,
    sedePropietarioId:U.carlos.sedeId,sedeSolicitanteId:U.maria.sedeId,estado:"FINALIZADO",
    confirmacionPropietario:true,confirmacionSolicitante:true,confirmadoPropietarioEn:date,confirmadoSolicitanteEn:date,
    creadoEn:date,finalizadoEn:date}});
 }
 await db.usuario.update({where:{id:U.maria.id},data:{nivelParticipacion:"FRECUENTE"}});
 await db.usuario.update({where:{id:U.carlos.id},data:{nivelParticipacion:"FRECUENTE"}});
 for(const [key,owner] of [["mar-target1","pedro"],["mar-target2","sofia"]])await prod(key,owner,"Libros","RN03 "+key);
 await prod("mar-off1","maria","Accesorios","RN03 Oferta María 1");
 await prod("mar-off2","maria","Accesorios","RN03 Oferta María 2");
 await req("mar-p1","maria","mar-target1","mar-off1");
 await req("mar-p2","maria","mar-target2","mar-off2");
 for(const [key,owner] of [["ini-target1","pedro"],["ini-target2","carlos"]])await prod(key,owner,"Accesorios","RN03 "+key);
 await prod("ini-off1","inicial","Libros","RN03 Oferta Elena 1");
 await prod("ini-off2","inicial","Libros","RN03 Oferta Elena 2");
 await req("ini-p1","inicial","ini-target1","ini-off1");
 // Elena enviará la segunda solicitud durante la demostración y llegará a 2/2.
 await prod("ini-target3","pedro","Accesorios","RN03 Tercera propuesta bloqueada");
 // RN04 categoría libre vs obligatoria.
 // Luis activará "Solo misma categoría" desde la edición durante la exposición.
 await prod("locked","luis","Libros","RN04 Libro configurable de Luis");
 await prod("book","mateo","Libros","RN04 Libro compatible de Mateo");
 await prod("bag","mateo","Accesorios","RN04 Mochila incompatible de Mateo");
 await prod("unlocked","luis","Libros","RN04 Libro sin restricción");
 // RN-05: Sofía editará los audífonos con 3 fotos, quitará dos y verá el bloqueo.
 await prod("electro","sofia","Electrónica","RN05 Audífonos tres fotografías");
 await prod("bag1","sofia","Accesorios","RN05 Mochila una fotografía");
 // Un intercambio activo de CHAT, más otros dos independientes para confirmar/cancelar.
 async function active(key, owner, asker, chat = false) {
   await prod(key + "t", owner, "Libros", key.toUpperCase() + " Libro reservado", {state:"RESERVADO"});
   await prod(key + "o", asker, "Accesorios", key.toUpperCase() + " Accesorio reservado", {state:"RESERVADO"});
   const request = await req(key + "r", asker, key + "t", key + "o", {estado:"ACEPTADA"});

   // Crear por separado simplifica la persistencia y evita objetos anidados ambiguos.
   const exchange = await db.intercambio.create({
     data: {
       solicitudIntercambioId: request.id,
       propietarioId: U[owner].id,
       solicitanteId: U[asker].id,
       sedePropietarioId: U[owner].sedeId,
       sedeSolicitanteId: U[asker].sedeId,
       estado: "ACTIVO"
     }
   });
   const conversation = await db.conversacion.create({
     data: {intercambioId: exchange.id}
   });

   if (chat) {
     await db.mensaje.createMany({
       data: [
         {conversacionId: conversation.id, autorId: U[owner].id, contenido:"Hola, ¿coordinamos el intercambio?"},
         {conversacionId: conversation.id, autorId: U[asker].id, contenido:"Claro, conversamos por aquí."}
       ]
     });
   }

   return {...exchange, conversacion: conversation};
 }
 const chat=await active("chat","pedro","valeria",true);
 const cancel=await active("cancelar","luis","pedro");
 const finish=await active("confirmar","sofia","valeria");
 await prod("crud","ana","Libros","CRUD Publicación editable");
 console.log(JSON.stringify({ok:true,cuentas:people.map(x=>x[0]+"@utp.edu.pe"),
  productos:Object.keys(P).length,claveTemporal:pwd,casos:{rn01:P.rn01.id,rn02Alta:P.alta.id,rn02Normal:P.normal.id,
  rn04:P.locked.id,rn05:P.electro.id,chat:{intercambioId:chat.id,conversacionId:chat.conversacion.id},
  cancelar:cancel.id,confirmar:finish.id,
  rn03:{segundo:P["ini-target2"].id,tercero:P["ini-target3"].id},
  rn04:{producto:P.locked.id,libro:P.book.id,mochila:P.bag.id},
  rn05:{electronica:P.electro.id}}},null,2));
}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>db.$disconnect());
