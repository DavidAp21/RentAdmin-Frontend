import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService, Row } from './api.service';
import { downloadPdf, PdfSection } from './pdf';

type Module = 'locales'|'inquilinos'|'contratos'|'pagos';
type Page = 'dashboard'|Module;
type Option = {value: any; label: string};
type Field = {key:string; label:string; type:string; required?:boolean; options?:Option[]; min?:number; max?:number; step?:string; readonly?:boolean};
const opts = (...values:string[]): Option[] => values.map(value=>({value,label:value}));
const f = (key:string,label:string,type='text',required=false,extra:Partial<Field>={}): Field => ({key,label,type,required,...extra});
const titles: Record<Page,string> = {dashboard:'Panel general',locales:'Locales comerciales',inquilinos:'Inquilinos',contratos:'Contratos',pagos:'Pagos y mensualidades'};
@Component({selector:'app-root',standalone:true,imports:[CommonModule,FormsModule],templateUrl:'./app.component.html'})
export class AppComponent implements OnInit {
  api=inject(ApiService);
  page:Page='dashboard'; titles=titles;
  menu:{key:Page;label:string;icon:string}[]=[{key:'dashboard',label:'Inicio',icon:'▦'},{key:'locales',label:'Locales',icon:'▤'},{key:'inquilinos',label:'Inquilinos',icon:'♙'},{key:'contratos',label:'Contratos',icon:'▧'},{key:'pagos',label:'Pagos',icon:'S/'}];
  username='admin'; password=''; showPassword=false; lastUpdated:Date|null=null; dashboardPayments:Row[]=[]; dashboardContracts:Row[]=[]; pdfRow:Row|null=null; statusFilter=''; busy=false; error=''; notice=''; search='';
  rows:Row[]=[]; summary:Row={}; locals:Row[]=[]; tenants:Row[]=[]; contracts:Row[]=[];
  editing=false; editId:number|null=null; form:Row={}; fields:Field[]=[];
  get logged(){return !!this.api.token;}
  get module():Module {return this.page as Module;}
  get filtered(){const q=this.search.toLocaleLowerCase().trim(); return this.rows.filter(r=>(!this.statusFilter||this.display(this.page==='inquilinos'?'activo':'estado',r[this.page==='inquilinos'?'activo':'estado'])===this.statusFilter)&&(!q||Object.values(r).some(v=>String(v??'').toLocaleLowerCase().includes(q))));}
  get columns():{key:string;label:string}[]{
    switch(this.page){
      case 'locales':return [{key:'codigo',label:'Código'},{key:'nombre',label:'Local'},{key:'areaM2',label:'Área (m²)'},{key:'precioMensual',label:'Precio mensual'},{key:'estado',label:'Estado'}];
      case 'inquilinos':return [{key:'nombreCompleto',label:'Nombre'},{key:'numeroDocumento',label:'Documento'},{key:'telefono',label:'Teléfono'},{key:'correo',label:'Correo'},{key:'activo',label:'Estado'}];
      case 'contratos':return [{key:'nombreLocal',label:'Local'},{key:'nombreInquilino',label:'Inquilino'},{key:'fechaInicio',label:'Inicio'},{key:'fechaFin',label:'Fin'},{key:'montoMensual',label:'Mensualidad'},{key:'estado',label:'Estado'}];
      case 'pagos':return [{key:'nombreLocal',label:'Local'},{key:'nombreInquilino',label:'Inquilino'},{key:'fechaVencimiento',label:'Vencimiento'},{key:'fechaPago',label:'Fecha de pago'},{key:'monto',label:'Monto'},{key:'estado',label:'Estado'}];
      default:return [];
    }
  }
  metrics=[{key:'totalLocales',label:'Locales registrados',icon:'▤'},{key:'localesOcupados',label:'Locales ocupados',icon:'◆'},{key:'localesDisponibles',label:'Locales disponibles',icon:'▢'},{key:'localesMantenimiento',label:'En mantenimiento',icon:'◇'},{key:'totalInquilinos',label:'Inquilinos',icon:'♙'},{key:'contratosActivos',label:'Contratos activos',icon:'▧'},{key:'pagosPendientes',label:'Pagos pendientes',icon:'◷'},{key:'pagosVencidos',label:'Pagos vencidos',icon:'!'},{key:'pagosRealizados',label:'Pagos realizados',icon:'✓'},{key:'ingresosDelMes',label:'Ingresos del mes',icon:'S/'},{key:'montoPendiente',label:'Monto pendiente',icon:'S/'}];
  ngOnInit(){if(this.logged) void this.go('dashboard');}
  async login(){this.busy=true;this.error='';try{await this.api.login(this.username,this.password);this.password='';this.showPassword=false;await this.go('dashboard');}catch(e){this.handle(e,true);}finally{this.busy=false;}}
  logout(){this.api.logout();this.page='dashboard';this.rows=[];this.summary={};this.editing=false;this.error='';this.notice='';this.password='';this.showPassword=false;this.dashboardPayments=[];this.dashboardContracts=[];this.pdfRow=null;}
  async go(page:Page){this.page=page;this.search='';this.statusFilter='';this.pdfRow=null;this.editing=false;this.notice='';await this.reload();}
  async reload(){this.busy=true;this.error='';try{if(this.page==='dashboard'){const [summary,payments,contracts]=await Promise.all([this.api.dashboard(),this.api.list('pagos'),this.api.list('contratos')]);this.summary=summary;this.dashboardPayments=payments;this.dashboardContracts=contracts;this.lastUpdated=new Date();}else{this.rows=await this.api.list(this.page);}}catch(e){this.handle(e);}finally{this.busy=false;}}
  async open(row?:Row){this.pdfRow=null;this.error='';this.notice='';this.busy=true;try{
    this.editId=row?.['id']??null;
    if(this.page==='contratos'){[this.locals,this.tenants]=await Promise.all([this.api.list('locales'),this.api.list('inquilinos')]);}
    if(this.page==='pagos'){this.contracts=await this.api.list('contratos');}
    const num={min:0,step:'0.01'};const edit=!!row;
    switch(this.page){
      case 'locales':this.fields=[f('codigo','Código','text',true,{max:20}),f('nombre','Nombre','text',true,{max:100}),f('direccion','Dirección','text',true,{max:200}),f('descripcion','Descripción','textarea',false,{max:500}),f('areaM2','Área (m²)','number',true,{...num,min:0.01}),f('precioMensual','Precio mensual (S/)','number',true,{...num,min:0.01}),f('estado','Estado','select',true,{options:row?.['estado']==='OCUPADO'?opts('OCUPADO'):opts('DISPONIBLE','MANTENIMIENTO'),readonly:row?.['estado']==='OCUPADO'})];this.form={estado:'DISPONIBLE'};break;
      case 'inquilinos':this.fields=[f('nombreCompleto','Nombre completo o razón social','text',true,{max:150}),f('tipoDocumento','Tipo de documento','select',true,{options:opts('DNI','RUC','CE')}),f('numeroDocumento','Número de documento','text',true,{max:20}),f('telefono','Teléfono','text',true,{max:20}),f('correo','Correo','email',false,{max:100}),f('direccion','Dirección','text',false,{max:200}),f('activo','Estado','select',true,{options:[{value:true,label:'Activo'},{value:false,label:'Inactivo'}]})];this.form={tipoDocumento:'DNI',activo:true};break;
      case 'contratos':this.fields=[f('localId','Local comercial','select',true,{readonly:edit,options:this.locals.filter(x=>x['estado']==='DISPONIBLE'||x['id']===row?.['localId']).map(x=>({value:x['id'],label:x['codigo']+' · '+x['nombre']}))}),f('inquilinoId','Inquilino','select',true,{readonly:edit,options:this.tenants.filter(x=>x['activo']||x['id']===row?.['inquilinoId']).map(x=>({value:x['id'],label:x['nombreCompleto']}))}),f('fechaInicio','Fecha de inicio','date',true),f('fechaFin','Fecha de fin','date',true),f('montoMensual','Mensualidad (S/)','number',true,{...num,min:0.01}),f('garantia','Garantía (S/)','number',true,num),f('estado','Estado','select',true,{options:edit?opts('ACTIVO','FINALIZADO','CANCELADO'):opts('ACTIVO')}),f('observaciones','Observaciones','textarea',false,{max:500})];this.form={estado:'ACTIVO',garantia:0};break;
      case 'pagos':this.fields=[f('contratoId','Contrato','select',true,{readonly:edit,options:this.contracts.map(x=>({value:x['id'],label:'#'+x['id']+' · '+x['nombreLocal']+' / '+x['nombreInquilino']}))}),f('fechaVencimiento','Vencimiento','date',true),f('fechaPago','Fecha de pago (opcional)','date'),f('monto','Monto (S/)','number',true,{...num,min:0.01}),f('metodoPago','Método de pago (opcional)','select',false,{options:opts('EFECTIVO','TRANSFERENCIA','YAPE','PLIN')}),f('observaciones','Observaciones','textarea',false,{max:500})];this.form={};break;
    }
    for(const field of this.fields){if(row)this.form[field.key]=row[field.key]??null;else if(!(field.key in this.form))this.form[field.key]=null;}
    this.editing=true;
  }catch(e){this.handle(e);}finally{this.busy=false;}}
  changed(key:string){if(!this.editId&&this.page==='contratos'&&key==='localId'){const x=this.locals.find(r=>r['id']===this.form['localId']);if(x)this.form['montoMensual']=x['precioMensual'];}if(!this.editId&&this.page==='pagos'&&key==='contratoId'){const x=this.contracts.find(r=>r['id']===this.form['contratoId']);if(x)this.form['monto']=x['montoMensual'];}}
  async save(){this.error='';this.notice='';this.busy=true;try{const body:Row={};for(const field of this.fields){const v=this.form[field.key];body[field.key]=v===''?null:v;}const saved=await this.api.save(this.module,body,this.editId);this.pdfRow=(this.page==='inquilinos'||this.page==='contratos')?saved:null;this.editing=false;await this.reload();if(!this.error)this.notice='Registro guardado correctamente.';}catch(e){this.handle(e);}finally{this.busy=false;}}
  async remove(row:Row){this.pdfRow=null;if(!window.confirm('¿Eliminar el registro #'+row['id']+'? Esta operación no se puede deshacer.'))return;this.busy=true;this.notice='';this.error='';try{await this.api.remove(this.module,row['id']);await this.reload();if(!this.error)this.notice='Registro eliminado.';}catch(e){this.handle(e);}finally{this.busy=false;}}
  get states():string[]{const key=this.page==='inquilinos'?'activo':'estado';return [...new Set(this.rows.map(r=>this.display(key,r[key])))].sort();}
  get occupancyRate(){return this.share('localesOcupados','totalLocales');}
  share(key:string,total:string){const n=Number(this.summary[total]??0);return n?Math.round(Number(this.summary[key]??0)*100/n):0;}
  get collectionRate(){const paid=Number(this.summary['pagosRealizados']??0),total=paid+Number(this.summary['pagosPendientes']??0)+Number(this.summary['pagosVencidos']??0);return total?Math.round(paid*100/total):0;}
  get occupancyGradient(){const total=Number(this.summary['totalLocales']??0);if(!total)return '#e8e1d8';const a=100*Number(this.summary['localesOcupados']??0)/total,b=a+100*Number(this.summary['localesDisponibles']??0)/total;return `conic-gradient(#9b492c 0% ${a}%,#667b66 ${a}% ${b}%,#c5a05f ${b}% 100%)`;}
  get monthlyIncome(){const now=new Date();const months=Array.from({length:6},(_,i)=>{const date=new Date(now.getFullYear(),now.getMonth()-5+i,1);const key=`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}`;return {key,label:date.toLocaleDateString('es-PE',{month:'short'}).replace('.',''),amount:this.dashboardPayments.filter(p=>p['estado']==='PAGADO'&&String(p['fechaPago']??'').startsWith(key)).reduce((sum,p)=>sum+Number(p['monto']??0),0)};});const max=Math.max(1,...months.map(m=>m.amount));return months.map(m=>({...m,height:m.amount/max*100}));}
  get duePayments(){return this.dashboardPayments.filter(p=>p['estado']!=='PAGADO').sort((a,b)=>String(a['fechaVencimiento']).localeCompare(String(b['fechaVencimiento']))).slice(0,5);}
  get activeContracts(){return this.dashboardContracts.filter(c=>c['estado']==='ACTIVO').sort((a,b)=>String(a['fechaFin']).localeCompare(String(b['fechaFin']))).slice(0,5);}
  async quickAdd(page:Module){await this.go(page);if(!this.error)await this.open();}
  async exportDocument(row:Row){this.error='';try{const val=(v:any)=>v===null||v===undefined||v===''?'No registrado':String(v);const money=(v:any)=>this.display('monto',v);const issued=new Date().toLocaleDateString('es-PE');let sections:PdfSection[];
    if(this.page==='inquilinos'){
      sections=[{title:'01 / Identificación',lines:[`Código interno: #${val(row['id'])}`,`Nombre / razón social: ${val(row['nombreCompleto'])}`,`Documento: ${val(row['tipoDocumento'])} ${val(row['numeroDocumento'])}`,`Estado: ${row['activo']?'Activo':'Inactivo'}`]},{title:'02 / Datos de contacto',lines:[`Teléfono: ${val(row['telefono'])}`,`Correo: ${val(row['correo'])}`,`Dirección: ${val(row['direccion'])}`]},{title:'03 / Uso del documento',lines:['Ficha interna de registro. Contiene datos personales: conservar de manera privada y compartir únicamente con autorización.']}];
      downloadPdf(`Ficha-inquilino-${row['id']}.pdf`,'Ficha de inquilino',`Registro #${row['id']}  |  Emitido: ${issued}`,sections);
    }else if(this.page==='contratos'){
      this.busy=true;const [locals,tenants]=await Promise.all([this.api.list('locales'),this.api.list('inquilinos')]);const local=locals.find(x=>x['id']===row['localId']);const tenant=tenants.find(x=>x['id']===row['inquilinoId']);
      sections=[{title:'01 / Partes y local',lines:['Arrendador: por completar (no registrado en el sistema).',`Arrendatario: ${val(tenant?.['nombreCompleto']??row['nombreInquilino'])}`,`Documento: ${val(tenant?.['tipoDocumento'])} ${val(tenant?.['numeroDocumento'])}`,`Local: ${val(row['nombreLocal'])} | Código: ${val(local?.['codigo'])}`,`Dirección: ${val(local?.['direccion'])}`,`Área: ${val(local?.['areaM2'])} m²`]},{title:'02 / Condiciones registradas',lines:[`Inicio: ${val(row['fechaInicio'])}    Fin: ${val(row['fechaFin'])}`,`Renta mensual: ${money(row['montoMensual'])}`,`Garantía: ${money(row['garantia'])}`,`Estado del registro: ${val(row['estado'])}`,`Observaciones: ${val(row['observaciones'])}`]},{title:'03 / Declaración de simulación',lines:['Documento académico generado automáticamente a partir del registro. No constituye un contrato firmado ni acredita un acuerdo legal. Las condiciones definitivas y la identidad del arrendador deberán verificarse antes de cualquier uso real.']},{title:'04 / Espacio referencial de firmas',lines:['Arrendador: __________________________','Arrendatario: _________________________']}];
      downloadPdf(`Contrato-simulado-${row['id']}.pdf`,'Contrato de alquiler - SIMULACIÓN',`Contrato #${row['id']}  |  Emitido: ${issued}`,sections);
    }
  }catch(e){this.handle(e);}finally{this.busy=false;}}
  display(key:string,v:any){if(v===null||v===undefined||v==='')return '—';if(key==='activo')return v?'ACTIVO':'INACTIVO';if(['precioMensual','montoMensual','monto','ingresosDelMes','montoPendiente'].includes(key))return new Intl.NumberFormat('es-PE',{style:'currency',currency:'PEN'}).format(Number(v));return String(v);}
  handle(e:any,login=false){if(e.status===401){if(!login)this.logout();this.error=login?'Usuario o contraseña incorrectos.':'Sesión vencida. Inicia sesión nuevamente.';return;}if(e.status===0){this.error='No se pudo conectar con el backend en localhost:8080.';return;}const b=e.error;this.error=b?.mensaje||b?.message||(b&&typeof b==='object'&&!Array.isArray(b)&&Object.values(b).every(v=>typeof v==='string')?Object.values(b).join(' · '):null)||e.message||'No se pudo completar la operación.';}
}
