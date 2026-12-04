// Estado del carrito cargado desde localStorage
let carrito = JSON.parse(localStorage.getItem('carritoMercadoIntegral')) || [];
let productosCatalogo = [];

// Referencias al DOM
const productosContainer = document.getElementById('productos-container');
const estadoCarga = document.getElementById('estado-carga');
const contadorCarrito = document.getElementById('contador-carrito');
const listaCarrito = document.getElementById('lista-carrito');
const totalCarrito = document.getElementById('total-carrito');
const modalCarrito = document.getElementById('modal-carrito');
const btnAbrirCarrito = document.getElementById('btn-abrir-carrito');
const btnCerrarCarrito = document.getElementById('btn-cerrar-carrito');
const btnVaciarCarrito = document.getElementById('btn-vaciar-carrito');
const btnFinalizarCompra = document.getElementById('btn-finalizar-compra');
const toast = document.getElementById('toast');
const formContacto = document.getElementById('form-contacto');
const formFeedback = document.getElementById('form-feedback');

// 1. Fetch API: Obtener productos desde API REST
async function cargarProductos() {
  try {
    const respuesta = await fetch('https://dummyjson.com/products/category/groceries?limit=8');
    if (!respuesta.ok) {
      throw new Error('No se pudieron obtener los productos de la API.');
    }
    const datos = await respuesta.json();
    productosCatalogo = datos.products;
    estadoCarga.style.display = 'none';
    renderizarProductos(productosCatalogo);
  } catch (error) {
    estadoCarga.textContent = 'Ocurrió un error al cargar el catálogo. Intentá nuevamente más tarde.';
    console.error(error);
  }
}

// Renderizar tarjetas de productos en el DOM
function renderizarProductos(productos) {
  productosContainer.innerHTML = '';

  productos.forEach((producto) => {
    const card = document.createElement('article');
    card.classList.add('card');

    // Precio ajustado a formato local visual
    const precioFormateado = (producto.price * 1000).toFixed(2);

    card.innerHTML = `
      <div>
        <img src="${producto.thumbnail}" alt="${producto.title}" loading="lazy">
        <h3>${producto.title}</h3>
        <p class="card-precio">$${precioFormateado}</p>
      </div>
      <button class="btn-agregar" data-id="${producto.id}" aria-label="Agregar ${producto.title} al carrito">
        Agregar al carrito
      </button>
    `;

    productosContainer.appendChild(card);
  });

  // Delegación de eventos para botones "Agregar al carrito"
  document.querySelectorAll('.btn-agregar').forEach((boton) => {
    boton.addEventListener('click', (e) => {
      const idProducto = parseInt(e.target.getAttribute('data-id'), 10);
      agregarAlCarrito(idProducto);
    });
  });
}

// 2. Funciones del Carrito Dinámico + LocalStorage
function guardarCarrito() {
  localStorage.setItem('carritoMercadoIntegral', JSON.stringify(carrito));
}

function agregarAlCarrito(id) {
  const productoSeleccionado = productosCatalogo.find((p) => p.id === id);
  if (!productoSeleccionado) return;

  const itemExistente = carrito.find((item) => item.id === id);

  if (itemExistente) {
    itemExistente.cantidad += 1;
  } else {
    carrito.push({
      id: productoSeleccionado.id,
      title: productoSeleccionado.title,
      price: productoSeleccionado.price * 1000,
      cantidad: 1
    });
  }

  guardarCarrito();
  actualizarCarritoUI();
  mostrarNotificacion(`"${productoSeleccionado.title}" agregado al carrito`);
}

function cambiarCantidad(id, delta) {
  const item = carrito.find((p) => p.id === id);
  if (!item) return;

  item.cantidad += delta;

  if (item.cantidad <= 0) {
    eliminarDelCarrito(id);
  } else {
    guardarCarrito();
    actualizarCarritoUI();
  }
}

function eliminarDelCarrito(id) {
  carrito = carrito.filter((item) => item.id !== id);
  guardarCarrito();
  actualizarCarritoUI();
  mostrarNotificacion('Producto eliminado del carrito');
}

function actualizarCarritoUI() {
  // Actualizar contador del header
  const totalUnidades = carrito.reduce((acc, item) => acc + item.cantidad, 0);
  contadorCarrito.textContent = totalUnidades;

  // Renderizar lista del modal
  listaCarrito.innerHTML = '';

  if (carrito.length === 0) {
    listaCarrito.innerHTML = '<p class="estado-mensaje">Tu carrito está vacío.</p>';
    totalCarrito.textContent = '0.00';
    return;
  }

  let montoTotal = 0;

  carrito.forEach((item) => {
    const subtotal = item.price * item.cantidad;
    montoTotal += subtotal;

    const divItem = document.createElement('div');
    divItem.classList.add('item-carrito');
    divItem.innerHTML = `
      <div class="item-info">
        <h4>${item.title}</h4>
        <p>$${item.price.toFixed(2)} x ${item.cantidad} = <strong>$${subtotal.toFixed(2)}</strong></p>
      </div>
      <div class="item-controles">
        <button class="btn-cantidad" onclick="cambiarCantidad(${item.id}, -1)" aria-label="Disminuir cantidad de ${item.title}">-</button>
        <span>${item.cantidad}</span>
        <button class="btn-cantidad" onclick="cambiarCantidad(${item.id}, 1)" aria-label="Aumentar cantidad de ${item.title}">+</button>
        <button class="btn-eliminar" onclick="eliminarDelCarrito(${item.id})" aria-label="Eliminar ${item.title}">X</button>
      </div>
    `;
    listaCarrito.appendChild(divItem);
  });

  totalCarrito.textContent = montoTotal.toFixed(2);
}

// Notificación visual temporal
function mostrarNotificacion(mensaje) {
  toast.textContent = mensaje;
  toast.classList.remove('oculto');
  setTimeout(() => {
    toast.classList.add('oculto');
  }, 2500);
}

// Eventos del modal del carrito
btnAbrirCarrito.addEventListener('click', () => {
  modalCarrito.classList.remove('oculto');
});

btnCerrarCarrito.addEventListener('click', () => {
  modalCarrito.classList.add('oculto');
});

modalCarrito.addEventListener('click', (e) => {
  if (e.target === modalCarrito) {
    modalCarrito.classList.add('oculto');
  }
});

btnVaciarCarrito.addEventListener('click', () => {
  if (carrito.length === 0) return;
  carrito = [];
  guardarCarrito();
  actualizarCarritoUI();
  mostrarNotificacion('Se vació el carrito');
});

btnFinalizarCompra.addEventListener('click', () => {
  if (carrito.length === 0) {
    mostrarNotificacion('Agregá productos antes de finalizar la compra');
    return;
  }
  carrito = [];
  guardarCarrito();
  actualizarCarritoUI();
  modalCarrito.classList.add('oculto');
  mostrarNotificacion('¡Gracias por tu compra en Mercado Integral!');
});

// 3. Validación de Formulario de Contacto en el DOM
formContacto.addEventListener('submit', async (e) => {
  e.preventDefault();

  const nombre = document.getElementById('nombre').value.trim();
  const email = document.getElementById('email').value.trim();
  const mensaje = document.getElementById('mensaje').value.trim();
  const regexEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!nombre || !email || !mensaje) {
    formFeedback.textContent = 'Por favor, completá todos los campos obligatorios.';
    formFeedback.className = 'form-feedback error';
    return;
  }

  if (!regexEmail.test(email)) {
    formFeedback.textContent = 'Ingresá un correo electrónico válido.';
    formFeedback.className = 'form-feedback error';
    return;
  }

  // Envío asíncrono compatible con Formspree
  try {
    const response = await fetch(formContacto.action, {
      method: formContacto.method,
      body: new FormData(formContacto),
      headers: { Accept: 'application/json' }
    });

    if (response.ok) {
      formFeedback.textContent = '¡Mensaje enviado con éxito! Te responderemos a la brevedad.';
      formFeedback.className = 'form-feedback exito';
      formContacto.reset();
    } else {
      formFeedback.textContent = 'Configurá tu URL de Formspree en el atributo action del formulario para recibir mensajes.';
      formFeedback.className = 'form-feedback error';
    }
  } catch (error) {
    formFeedback.textContent = 'Error de conexión al enviar el mensaje.';
    formFeedback.className = 'form-feedback error';
  }
});

// Inicialización al cargar la página
document.addEventListener('DOMContentLoaded', () => {
  cargarProductos();
  actualizarCarritoUI();
});