const $ = (selector) => document.querySelector(selector);
const STORE = 'listdom';
const products = [
 {id:1,name:'Монстера',category:'Декоративно-лиственные',price:1890,description:'Растение с крупными резными листьями. Любит яркий рассеянный свет.',image:'images/plant1.svg'},
 {id:2,name:'Фикус',category:'Для начинающих',price:1590,description:'Классическое комнатное растение с плотной листвой.',image:'images/plant2.svg'},
 {id:3,name:'Сансевиерия',category:'Для начинающих',price:990,description:'Неприхотливое растение, хорошо подходит для начинающих.',image:'images/plant3.svg'},
 {id:4,name:'Калатея',category:'Декоративно-лиственные',price:2190,description:'Декоративные листья с выразительным узором.',image:'images/plant4.svg'},
 {id:5,name:'Замиокулькас',category:'Для начинающих',price:1790,description:'Выносливое растение с блестящими листьями.',image:'images/plant5.svg'},
 {id:6,name:'Пеперомия',category:'Компактные',price:790,description:'Компактное растение для небольшого пространства.',image:'images/plant6.svg'}
];
const money = n => n.toLocaleString('ru-RU') + ' ₽';
const get = (key, fallback) => { try { return JSON.parse(localStorage.getItem(STORE+'-'+key)) ?? fallback; } catch { return fallback; } };
const put = (key, value) => { try { localStorage.setItem(STORE+'-'+key, JSON.stringify(value)); } catch {} };
function notify(message) { const toast=$('#toast'); if(!toast) return; toast.textContent=message; toast.hidden=false; window.setTimeout(()=>toast.hidden=true,2400); }

// Сценарий 1. Переключение темы с сохранением в localStorage.
function applyTheme(theme) {
 document.documentElement.dataset.theme=theme;
 const button=$('#theme-toggle');
 if(button){ const dark=theme==='dark'; button.textContent=dark?'Светлая тема':'Тёмная тема'; button.setAttribute('aria-pressed',String(dark)); }
 put('theme',theme);
}
applyTheme(get('theme','light')==='dark'?'dark':'light');
$('#theme-toggle')?.addEventListener('click',()=>applyTheme(document.documentElement.dataset.theme==='dark'?'light':'dark'));

// Карточки создаются динамически средствами DOM.
function createProductCard(product) {
 const article=document.createElement('article'); article.className='product-card';
 article.innerHTML=`<div class="photo"><img src="${product.image}" alt="${product.name}"></div>
 <div class="product-body"><p class="product-category">${product.category}</p><h3>${product.name}</h3>
 <p>${product.description}</p><strong class="price">${money(product.price)}</strong>
 <div class="product-actions"><button type="button" class="outline" data-detail="${product.id}">Подробнее</button>
 <button type="button" data-buy="${product.id}">В корзину</button></div></div>`;
 return article;
}
function fillGrid(target,list){ target.replaceChildren(...list.map(createProductCard)); }
if($('#featured')) fillGrid($('#featured'),[products[0],products[2],products[4]]);

// Сценарий 2. Поиск, фильтрация и сортировка каталога.
if($('#product-list')){
 const search=$('#product-search'), category=$('#category'), sort=$('#sort');
 const chosen=new URLSearchParams(location.search).get('category');
 if([...category.options].some(o=>o.value===chosen)) category.value=chosen;
 function renderProducts(){
  const query=search.value.toLocaleLowerCase('ru').trim();
  const filtered=products.filter(p=>p.name.toLocaleLowerCase('ru').includes(query)&&(category.value==='all'||p.category===category.value));
  if(sort.value==='asc') filtered.sort((a,b)=>a.price-b.price);
  if(sort.value==='desc') filtered.sort((a,b)=>b.price-a.price);
  if(sort.value==='name') filtered.sort((a,b)=>a.name.localeCompare(b.name,'ru'));
  fillGrid($('#product-list'),filtered); $('#result-count').textContent='Найдено: '+filtered.length; $('#no-results').hidden=filtered.length>0;
 }
 search.addEventListener('input',renderProducts); category.addEventListener('change',renderProducts); sort.addEventListener('change',renderProducts); renderProducts();
}

// Сценарий 3. Корзина с сохранением данных.
let cart=get('cart',{});
if(!cart||typeof cart!=='object') cart={};
function renderCart(){
 const count=Object.values(cart).reduce((sum,q)=>sum+q,0);
 $('#cart-count').textContent=count;
 if(!$('#cart-items')) return;
 const items=products.filter(p=>cart[p.id]>0);
 $('#cart-items').replaceChildren();
 items.forEach(p=>{
  const row=document.createElement('div'); row.className='cart-row';
  row.innerHTML=`<span>${p.name} × ${cart[p.id]}</span><strong>${money(p.price*cart[p.id])}</strong>`;
  $('#cart-items').append(row);
 });
 $('#cart-empty').hidden=items.length>0;
 $('#cart-total').textContent=money(items.reduce((sum,p)=>sum+p.price*cart[p.id],0));
}
function addToCart(id){cart[id]=(cart[id]||0)+1;put('cart',cart);renderCart();notify('Добавлено в корзину');}
renderCart();
$('#clear-cart')?.addEventListener('click',()=>{cart={};put('cart',cart);renderCart();notify('Корзина очищена');});

// Сценарий 4. Модальное окно с подробной информацией о растении.
const dialog=$('#product-dialog');
function showProduct(id){
 const p=products.find(item=>item.id===Number(id)); if(!p||!dialog)return;
 $('#modal-content').innerHTML=`<img class="modal-image" src="${p.image}" alt="${p.name}"><p class="product-category">${p.category}</p><h2>${p.name}</h2><p>${p.description}</p><strong class="price">${money(p.price)}</strong><button type="button" data-modal-buy="${p.id}">Добавить в корзину</button>`;
 dialog.showModal();
}
$('.close')?.addEventListener('click',()=>dialog.close());
dialog?.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});

// Делегирование событий для динамических кнопок карточек.
document.addEventListener('click',e=>{
 const detail=e.target.closest('[data-detail]'); if(detail) showProduct(detail.dataset.detail);
 const buy=e.target.closest('[data-buy]'); if(buy) addToCart(Number(buy.dataset.buy));
 const modalBuy=e.target.closest('[data-modal-buy]'); if(modalBuy){addToCart(Number(modalBuy.dataset.modalBuy));dialog.close();}
});

// Сценарий 5. Слайдер галереи.
const slides=[
 {src:'images/plant1.svg',alt:'Монстера',caption:'Монстера — выразительные листья'},
 {src:'images/plant2.svg',alt:'Фикус',caption:'Фикус — уютная классика'},
 {src:'images/plant3.svg',alt:'Сансевиерия',caption:'Сансевиерия — неприхотливый характер'},
 {src:'images/plant4.svg',alt:'Калатея',caption:'Калатея — узорная листва'}
];
if($('#slide-photo')){
 let current=0;
 function renderSlide(){
  const s=slides[current]; $('#slide-photo').innerHTML=`<img src="${s.src}" alt="${s.alt}">`;
  $('#slide-caption').textContent=s.caption; $('#slide-number').textContent=(current+1)+' / '+slides.length;
  $('#dots').replaceChildren(...slides.map((_,i)=>{const b=document.createElement('button');b.type='button';b.className=i===current?'dot active':'dot';b.setAttribute('aria-label','Слайд '+(i+1));b.addEventListener('click',()=>{current=i;renderSlide();});return b;}));
 }
 $('#prev').addEventListener('click',()=>{current=(current-1+slides.length)%slides.length;renderSlide();});
 $('#next').addEventListener('click',()=>{current=(current+1)%slides.length;renderSlide();}); renderSlide();
}

// Сценарий 6. Валидация формы обратной связи с выводом ошибок.
if($('#feedback')){
 const form=$('#feedback'), budget=form.elements.budget;
 budget.addEventListener('input',()=>$('#budget-value').textContent=money(Number(budget.value)));
 form.addEventListener('submit',event=>{
  event.preventDefault(); let valid=true;
  const fields=['name','email','phone','subject','message','reply','agree'];
  fields.forEach(name=>{
   const field=form.elements[name]; const error=$(`[data-error="${name}"]`);
   let message='';
   if(name==='reply'&&!form.querySelector('[name="reply"]:checked')) message='Выберите способ связи.';
   else if(name==='agree'&&!field.checked) message='Необходимо согласие.';
   else if(!field.checkValidity()) message=field.validationMessage||'Проверьте значение.';
   if(error) error.textContent=message;
   if(message) valid=false;
  });
  const file=form.elements.attachment.files[0];
  const fileError=$('[data-error="attachment"]');
  if(file&&file.size>5*1024*1024){fileError.textContent='Размер файла не должен превышать 5 МБ.';valid=false;} else if(fileError) fileError.textContent='';
  $('#form-status').textContent=valid?'Спасибо! Форма проверена. В учебной версии данные никуда не отправляются.':'Исправьте ошибки в отмеченных полях.';
  $('#form-status').className=valid?'success':'error';
 });
 form.addEventListener('input',e=>{const name=e.target.name;const error=$(`[data-error="${name}"]`);if(error)error.textContent='';});
}
