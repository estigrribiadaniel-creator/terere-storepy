document.addEventListener('DOMContentLoaded', async () => {
  'use strict';
  const cfg = window.TERERE_SUPABASE_CONFIG || {};
  const configured = /^https:\/\/.+\.supabase\.co$/.test(cfg.url || '') && !!cfg.publishableKey && !String(cfg.publishableKey).includes('PEGA_AQUI');
  const hasSDK = !!window.supabase?.createClient;
  const client = configured && hasSDK ? window.supabase.createClient(cfg.url, cfg.publishableKey, {
    auth: { autoRefreshToken: true, persistSession: true, storage: window.sessionStorage, detectSessionInUrl: true, flowType: 'pkce' }
  }) : null;
  const phone = '595993233590';
  const $ = (id) => document.getElementById(id);
  const fmt = n => 'Gs. ' + Number(n || 0).toLocaleString('es-PY');
  const productsEl = $('products'), cartPanel = $('cart-panel');
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let cart = [], favorites = [], remoteProducts = [], adminProducts = [], adminUser = null;
  try { cart = JSON.parse(localStorage.getItem('terereStoreCart') || '[]'); if (!Array.isArray(cart)) cart=[]; } catch { cart=[]; }
  try { favorites = JSON.parse(localStorage.getItem('terereStoreFavorites') || '[]'); if (!Array.isArray(favorites)) favorites=[]; } catch { favorites=[]; }
  const saveCart = () => localStorage.setItem('terereStoreCart', JSON.stringify(cart));
  // Conserva búsqueda, favoritos y vista de detalles incluso antes de configurar Supabase.
  productsEl.querySelectorAll('.card').forEach(addTools);
  const productFromCard = card => ({ id: card.dataset.productId || '', name: card.querySelector('h3')?.textContent.trim() || 'Producto', price: Number((card.querySelector('.price')?.textContent || '').replace(/[^0-9]/g,'')) || 0, description: card.querySelector('.card-body p')?.textContent.trim() || '', image: card.querySelector('.product-image img')?.src || '', stock: card.querySelector('.add-cart')?.disabled ? 0 : 1, category: card.dataset.category || 'clasico' });
  function addTools(card) {
    const body=card.querySelector('.card-body'); if(!body || body.querySelector('.card-actions')) return;
    const name=card.querySelector('h3')?.textContent.trim() || '';
    const actions=document.createElement('div'); actions.className='card-actions';
    actions.innerHTML=`<button class="small-action" type="button" data-detail>Ver detalles</button><button class="small-action ${favorites.includes(name)?'fav-on':''}" type="button" data-fav>${favorites.includes(name)?'♥ Guardado':'♡ Favorito'}</button>`;
    body.appendChild(actions);
  }
  function applyFilters() {
    const q=($('product-search')?.value || '').trim().toLocaleLowerCase('es');
    const onlyFav=$('show-favorites')?.classList.contains('active');
    const cat=document.querySelector('.filter[data-filter].active')?.dataset.filter || 'todos';
    productsEl.querySelectorAll('.card').forEach(card=>{const d=productFromCard(card);const ok=(cat==='todos'||d.category===cat)&&(!q||(d.name+' '+d.description).toLocaleLowerCase('es').includes(q))&&(!onlyFav||favorites.includes(d.name));card.style.display=ok?'':'none';});
  }
  function addToCart(d) {
    if(!d.id){alert('Este catálogo aún no está conectado a la base de datos. El administrador debe terminar la configuración.');return;}
    const found=cart.find(x=>x.id===d.id); if(found) found.qty=Math.min(20,found.qty+1); else cart.push({id:d.id,name:d.name,price:d.price,qty:1});
    saveCart();renderCart();cartPanel.classList.add('open');
  }
  function renderCart() {
    $('cart-count').textContent=cart.reduce((s,x)=>s+x.qty,0);
    const items=$('cart-items');
    items.innerHTML=cart.length?cart.map((x,i)=>`<div class="cart-line"><span>${esc(x.name)}<br><strong>${fmt(x.price*x.qty)}</strong><br><button data-minus="${i}" type="button">−</button> <b>${x.qty}</b> <button data-plus="${i}" type="button">＋</button></span><span><button data-remove="${i}" type="button">Quitar</button></span></div>`).join(''):'<p>Tu carrito está vacío.</p>';
    $('cart-total').textContent='Total provisional: '+fmt(cart.reduce((s,x)=>s+x.price*x.qty,0));
  }
  productsEl.addEventListener('click', e=>{
    const card=e.target.closest('.card'); if(!card)return; const d=productFromCard(card);
    if(e.target.closest('.add-cart')) addToCart(d);
    if(e.target.closest('[data-fav]')) { favorites=favorites.includes(d.name)?favorites.filter(x=>x!==d.name):[...favorites,d.name]; localStorage.setItem('terereStoreFavorites',JSON.stringify(favorites)); const b=card.querySelector('[data-fav]');b.classList.toggle('fav-on',favorites.includes(d.name));b.textContent=favorites.includes(d.name)?'♥ Guardado':'♡ Favorito';applyFilters(); }
    if(e.target.closest('[data-detail]')) {
      const modal=$('detail-modal'),body=$('detail-body');
      body.innerHTML=`${d.image?`<img src="${esc(d.image)}" alt="${esc(d.name)}">`:''}<h2>${esc(d.name)}</h2><p>${esc(d.description)}</p><strong style="color:#245b43">${fmt(d.price)}</strong><p>Disponibilidad: ${d.stock?'Disponible':'Agotado'}</p><button class="btn" id="detail-add" type="button" ${d.stock?'':'disabled'}>Agregar al carrito</button><button class="filter" id="detail-close" type="button">Cerrar</button>`;
      modal.classList.add('open');$('detail-add')?.addEventListener('click',()=>{addToCart(d);modal.classList.remove('open');});$('detail-close').addEventListener('click',()=>modal.classList.remove('open'));
    }
  });
  $('cart-items').addEventListener('click',e=>{const i=Number(e.target.dataset.remove ?? e.target.dataset.plus ?? e.target.dataset.minus);if(!Number.isInteger(i)||i<0||i>=cart.length)return;if(e.target.hasAttribute('data-remove'))cart.splice(i,1);else if(e.target.hasAttribute('data-plus'))cart[i].qty=Math.min(20,cart[i].qty+1);else if(e.target.hasAttribute('data-minus')){cart[i].qty--;if(cart[i].qty<=0)cart.splice(i,1);}saveCart();renderCart();});
  $('cart-toggle').addEventListener('click',()=>cartPanel.classList.toggle('open'));$('cart-close').addEventListener('click',()=>cartPanel.classList.remove('open'));
  document.querySelectorAll('.filter[data-filter]').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('.filter[data-filter]').forEach(x=>x.classList.toggle('active',x===b));applyFilters();}));
  $('product-search')?.addEventListener('input',applyFilters);$('show-favorites')?.addEventListener('click',e=>{e.currentTarget.classList.toggle('active');applyFilters();});
  $('theme-toggle').addEventListener('click',()=>{document.body.classList.toggle('dark');localStorage.setItem('terereStoreDark',document.body.classList.contains('dark')?'1':'0');});if(localStorage.getItem('terereStoreDark')==='1')document.body.classList.add('dark');
  $('detail-modal').addEventListener('click',e=>{if(e.target===$('detail-modal'))$('detail-modal').classList.remove('open');});

  function renderRemoteProduct(p) {
    const card=document.createElement('article');card.className='card';card.dataset.remote='yes';card.dataset.category=p.category;card.dataset.productId=p.id;
    const image=p.image_url?`<img src="${esc(p.image_url)}" alt="${esc(p.name)}" loading="lazy" referrerpolicy="no-referrer">`:'<div class="thermos"></div>';
    card.innerHTML=`<div class="product-image">${image}</div><div class="card-body"><h3>${esc(p.name)}</h3><p>${esc(p.description)}</p><div class="price">${fmt(p.price_pyg)}</div>${p.stock_qty>0?'<button class="add-cart" type="button">＋ Agregar al carrito</button>':'<button class="add-cart" type="button" disabled style="opacity:.55">Agotado</button>'}</div>`;addTools(card);return card;
  }
  async function loadCatalog() {
    if(!client){$('admin-auth-help').textContent='Falta configurar Supabase. Sigue la guía incluida en el proyecto.';return;}
    const {data,error}=await client.from('products').select('id,name,description,price_pyg,category,stock_qty,image_url,active').eq('active',true).order('created_at',{ascending:true});
    if(error){$('admin-auth-help').textContent='No se pudo cargar el catálogo. Comprueba la configuración de Supabase.';return;}
    remoteProducts=data||[];
    productsEl.querySelectorAll('[data-remote="yes"]').forEach(card=>card.remove());
    const cards=[...productsEl.querySelectorAll('.card:not([data-remote="yes"])')];
    for(const card of cards){const name=card.querySelector('h3')?.textContent.trim();const p=remoteProducts.find(x=>x.name===name);if(p){card.hidden=false;card.dataset.productId=p.id;card.dataset.category=p.category;card.querySelector('.price').textContent=fmt(p.price_pyg);const btn=card.querySelector('.add-cart');if(btn){btn.disabled=p.stock_qty<=0;btn.textContent=p.stock_qty>0?'＋ Agregar al carrito':'Agotado';}addTools(card);}else{card.hidden=true;}}
    remoteProducts.filter(p=>!cards.some(c=>c.querySelector('h3')?.textContent.trim()===p.name)).forEach(p=>productsEl.appendChild(renderRemoteProduct(p)));
    applyFilters();
  }
  function setLoginMessage(t){$('admin-login-status').textContent=t;}
  function updateAdminUI(user){adminUser=user;$('admin-login-box').hidden=!!user;$('admin-panel-box').hidden=!user;}
  async function verifyAdmin(user) {
    const {data,error}=await client.from('user_roles').select('role').eq('user_id',user.id).maybeSingle();
    if(error||data?.role!=='admin'){await client.auth.signOut();throw new Error('Esta cuenta no tiene permiso de administrador.');}
  }
  async function refreshAdmin() {
    const [{data:prods,error:pe},{data:orders,error:oe},{data:stats,error:se}]=await Promise.all([
      client.from('products').select('id,name,price_pyg,stock_qty,active').order('created_at',{ascending:false}),
      client.from('orders').select('id,order_code,total_pyg,status,created_at').order('created_at',{ascending:false}).limit(50),
      client.rpc('admin_order_stats')
    ]);
    if(pe||oe||se)throw new Error('No se pudieron cargar los datos privados.');
    const all=prods||[], os=orders||[]; adminProducts=all;
    $('stat-products').textContent=stats.products;$('stat-orders').textContent=stats.orders;$('stat-total').textContent=fmt(stats.total_pyg);
    $('admin-list').innerHTML='<strong>Productos del catálogo</strong>'+all.map(p=>`<div class="cart-line"><span>${esc(p.name)} · ${fmt(p.price_pyg)} · ${p.stock_qty>0?'Disponible':'Agotado'}</span><button class="small-action" data-archive="${p.id}" type="button">${p.active?'Ocultar':'Mostrar'}</button></div>`).join('');
    $('admin-orders').innerHTML='<h3>Pedidos recientes</h3>'+(os.length?os.map(o=>`<div class="cart-line"><span><strong>${esc(o.order_code)}</strong> · ${fmt(o.total_pyg)}<br><small>${new Date(o.created_at).toLocaleString('es-PY')} · ${esc(o.status)}</small></span></div>`).join(''):'<p>Aún no hay pedidos registrados.</p>');
  }
  $('admin-login').addEventListener('click',async()=>{
    if(!client){setLoginMessage('Primero configura la URL y la clave pública de Supabase.');return;}
    const email=$('admin-email').value.trim(),password=$('admin-pass').value;
    if(!email||!password){setLoginMessage('Escribe tu correo y contraseña.');return;}
    $('admin-login').disabled=true;setLoginMessage('Comprobando acceso…');
    try{const {data,error}=await client.auth.signInWithPassword({email,password});if(error)throw error;await verifyAdmin(data.user);updateAdminUI(data.user);await refreshAdmin();$('admin-pass').value='';}
    catch(e){setLoginMessage('No se pudo iniciar sesión. Comprueba los datos o inténtalo más tarde.');}
    finally{$('admin-login').disabled=false;}
  });
  $('admin-logout').addEventListener('click',async()=>{if(client)await client.auth.signOut();updateAdminUI(null);});
  async function uploadProductImage(file) {
    if(!file) return null;
    const allowed = {'image/jpeg':'jpg','image/png':'png','image/webp':'webp'};
    if(!allowed[file.type] || file.size<1 || file.size>2*1024*1024) throw new Error('La imagen debe ser JPG, PNG o WebP y pesar como máximo 2 MB.');
    // Comprobación básica de firma; Storage también limita MIME y tamaño en el servidor.
    const head = new Uint8Array(await file.slice(0,12).arrayBuffer());
    const isJpeg = head[0]===0xff && head[1]===0xd8 && head[2]===0xff;
    const isPng = head[0]===0x89 && head[1]===0x50 && head[2]===0x4e && head[3]===0x47;
    const isWebp = String.fromCharCode(...head.slice(0,4))==='RIFF' && String.fromCharCode(...head.slice(8,12))==='WEBP';
    if(!(isJpeg||isPng||isWebp)) throw new Error('El archivo no parece ser una imagen válida.');
    const path = `${adminUser.id}/${crypto.randomUUID()}.${allowed[file.type]}`;
    const {error} = await client.storage.from('product-images').upload(path,file,{contentType:file.type,cacheControl:'3600',upsert:false});
    if(error) throw new Error('No se pudo subir la imagen. Comprueba la configuración de Storage.');
    return { url: client.storage.from('product-images').getPublicUrl(path).data.publicUrl, path };
  }
  $('admin-add').addEventListener('click',async()=>{
    if(!client||!adminUser)return;
    const name=$('admin-name').value.trim(),price=Number($('admin-price').value),category=$('admin-category').value,stock=$('admin-stock').value==='Disponible'?100:0,description=$('admin-description').value.trim(),imageInput=$('admin-image').value.trim(),file=$('admin-image-file').files?.[0];
    if(name.length<1||name.length>100||!Number.isSafeInteger(price)||price<1||price>100000000||!['clasico','premium'].includes(category)||description.length>500||imageInput&&(!/^https:\/\//i.test(imageInput)||imageInput.length>1000)||file&&imageInput){alert('Revisa los datos. No combines archivo y enlace de imagen.');return;}
    const btn=$('admin-add');btn.disabled=true;
    let uploadedPath=null;
    try {
      let image=imageInput||null;
      if(file){
        const uploaded=await uploadProductImage(file);
        image=uploaded.url;uploadedPath=uploaded.path;
      }
      const {error}=await client.from('products').insert({name,price_pyg:price,category,stock_qty:stock,description,image_url:image,active:true});
      if(error){if(uploadedPath)await client.storage.from('product-images').remove([uploadedPath]);throw new Error('No se pudo guardar el producto. Comprueba los permisos.');}
      ['admin-name','admin-price','admin-description','admin-image'].forEach(id=>$(id).value='');$('admin-image-file').value='';
      await loadCatalog();await refreshAdmin();alert('Producto guardado para todos los visitantes.');
    } catch(e) { alert(e.message||'No se pudo guardar el producto.'); }
    finally { btn.disabled=false; }
  });
  $('admin-list').addEventListener('click',async e=>{const id=e.target.dataset.archive;if(!id||!client||!adminUser)return;const p=adminProducts.find(x=>x.id===id);const {error}=await client.from('products').update({active:!(p?.active??true)}).eq('id',id);if(error){alert('No se pudo actualizar el producto.');return;}await loadCatalog();await refreshAdmin();});

  $('checkout').addEventListener('click',async()=>{
    if(!cart.length){alert('Agrega al menos un producto al carrito.');return;}
    if(!client){alert('La tienda todavía no está conectada a Supabase.');return;}
    const name=$('buyer-name').value.trim(),city=$('buyer-city').value.trim();
    if(name.length<1||name.length>100||city.length<1||city.length>100||/[\u0000-\u001f\u007f]/.test(name+city)){alert('Para registrar el pedido, completa nombre y ciudad válidos.');return;}
    const btn=$('checkout');btn.disabled=true;btn.textContent='Registrando pedido…';
    try{
      const {data,error}=await client.functions.invoke('place-order',{body:{name,city,items:cart.map(x=>({product_id:x.id,quantity:x.qty}))}});
      if(error||!data?.order_code)throw new Error(data?.error||'No se pudo registrar el pedido.');
      const lines=(data.items||[]).map(x=>`- ${x.name} x${x.quantity}: ${fmt(x.line_total_pyg)}`).join('\n');
      const msg=`Hola, acabo de registrar el pedido ${data.order_code}:\n${lines}\nTotal confirmado: ${fmt(data.total_pyg)}\nNombre: ${name}\nCiudad: ${city}\n¿Me confirman el envío?`;
      cart=[];saveCart();renderCart();cartPanel.classList.remove('open');const url=`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;window.location.href=url;
    }catch(e){alert(e.message||'No se pudo registrar el pedido.');}
    finally{btn.disabled=false;btn.textContent='Enviar pedido por WhatsApp';}
  });
  renderCart();
  if(client){
    await loadCatalog();
    const {data:{session}}=await client.auth.getSession();
    if(session?.user){try{await verifyAdmin(session.user);updateAdminUI(session.user);await refreshAdmin();}catch{updateAdminUI(null);}}
    client.auth.onAuthStateChange((event,session)=>{if(!session){updateAdminUI(null);return;}if(event==='SIGNED_IN'||event==='TOKEN_REFRESHED'){queueMicrotask(async()=>{try{await verifyAdmin(session.user);updateAdminUI(session.user);await refreshAdmin();}catch{updateAdminUI(null);}});}});
  } else {
    $('admin-auth-help').textContent='Configura Supabase con la guía incluida. El catálogo inicial se muestra, pero los pedidos y el panel están desactivados hasta conectar el servidor.';
    $('checkout').disabled=true;
  }
});
