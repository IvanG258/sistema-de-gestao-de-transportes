// Gerenciador da página de viagens
document.addEventListener('DOMContentLoaded', async function() {
    await loadViagens();
    
    // Mostrar aviso para usuários não logados
    if (!AppState.isLoggedIn) {
        document.getElementById('loginWarning').classList.remove('hidden');
    }
});

async function loadViagens() {
    const loadingContainer = document.getElementById('loadingContainer');
    const viagensContainer = document.getElementById('viagensContainer');
    const noViagensMessage = document.getElementById('noViagensMessage');

    try {
        // Mostrar loading
        loadingContainer.classList.remove('hidden');
        viagensContainer.classList.add('hidden');
        noViagensMessage.classList.add('hidden');

        const response = await Utils.request(`${API_BASE_URL}/viagens.php`);

        if (response.success && response.viagens.length > 0) {
            renderViagens(response.viagens);
            viagensContainer.classList.remove('hidden');
        } else {
            noViagensMessage.classList.remove('hidden');
        }
    } catch (error) {
        Utils.showAlert('Erro ao carregar viagens: ' + error.message, 'error');
        noViagensMessage.classList.remove('hidden');
    } finally {
        loadingContainer.classList.add('hidden');
    }
}

function renderViagens(viagens) {
    const container = document.getElementById('viagensContainer');
    container.innerHTML = '';

    viagens.forEach(viagem => {
        const viagemCard = createViagemCard(viagem);
        container.appendChild(viagemCard);
    });
}

function createViagemCard(viagem) {
    const card = document.createElement('div');
    card.className = 'viagem-card';
    
    const dataPartida = Utils.formatRelativeDate(viagem.data_partida);
    const dataCompleta = Utils.formatDate(viagem.data_partida);
    const lugasDisponivel = viagem.capacidade_disponivel - viagem.capacidade_ocupada;
    
    // Criar lista de terminais intermediários
    let terminaisHtml = '';
    if (viagem.terminais_intermediarios && viagem.terminais_intermediarios.length > 0) {
        const terminaisList = viagem.terminais_intermediarios
            .map(terminal => `<span class="terminal-badge">${terminal.nome_terminal}</span>`)
            .join('');
        
        terminaisHtml = `
            <div class="terminais">
                <div class="terminais-title">Paradas intermediárias:</div>
                <div class="terminais-list">${terminaisList}</div>
            </div>
        `;
    }

    // Determinar cor do badge de disponibilidade
    let disponibilidadeBadge = '';
    if (lugasDisponivel > 10) {
        disponibilidadeBadge = '<span class="badge badge-success">Disponível</span>';
    } else if (lugasDisponivel > 0) {
        disponibilidadeBadge = '<span class="badge badge-warning">Poucos lugares</span>';
    } else {
        disponibilidadeBadge = '<span class="badge badge-error">Esgotado</span>';
    }

    card.innerHTML = `
        <div class="viagem-header">
            <div>
                <div class="viagem-destino">🚌 ${viagem.destino}</div>
                <div style="color: var(--text-secondary); font-size: 0.875rem;">
                    Partida: ${dataPartida}
                </div>
            </div>
            <div style="text-align: right;">
                ${disponibilidadeBadge}
                <div style="font-size: 0.875rem; color: var(--text-secondary); margin-top: 0.25rem;">
                    ${lugasDisponivel} de ${viagem.capacidade_disponivel} lugares
                </div>
            </div>
        </div>

        <div class="viagem-info">
            <div class="info-item">
                <span class="info-icon">📅</span>
                <span>${dataCompleta}</span>
            </div>
            <div class="info-item">
                <span class="info-icon">🚐</span>
                <span>${viagem.transporte.tipo_transporte} (${viagem.transporte.matricula})</span>
            </div>
            <div class="info-item">
                <span class="info-icon">👥</span>
                <span>Capacidade: ${viagem.transporte.capacidade} pessoas</span>
            </div>
            <div class="info-item">
                <span class="info-icon">🔧</span>
                <span>Estado: ${viagem.transporte.estado}</span>
            </div>
        </div>

        ${terminaisHtml}

        <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 1.5rem; padding-top: 1rem; border-top: 1px solid var(--border-color);">
            <div style="color: var(--text-secondary); font-size: 0.875rem;">
                <strong>Importante:</strong> Reserva virtual - confirme no terminal físico
            </div>
            <div>
                ${lugasDisponivel > 0 ? 
                    `<button class="btn btn-primary" onclick="reservarViagem(${viagem.id})" ${!AppState.isLoggedIn ? 'disabled title="Faça login para reservar"' : ''}>
                        ${AppState.isLoggedIn ? 'Reservar' : 'Login necessário'}
                    </button>` :
                    `<button class="btn btn-secondary" disabled>Esgotado</button>`
                }
            </div>
        </div>
    `;

    return card;
}

async function reservarViagem(viagemId) {
    if (!AppState.isLoggedIn) {
        Utils.showAlert('Você precisa fazer login para reservar uma viagem', 'warning');
        return;
    }

    // Confirmar reserva
    if (!confirm('Deseja confirmar a reserva desta viagem? Lembre-se de confirmar no terminal físico.')) {
        return;
    }

    try {
        const response = await Utils.request(`${API_BASE_URL}/reservas.php`, {
            method: 'POST',
            body: JSON.stringify({ viagem_id: viagemId })
        });

        if (response.success) {
            Utils.showAlert(response.message, 'success');
            
            // Recarregar viagens para atualizar disponibilidade
            await loadViagens();
            
            // Sugerir ir para página de reservas
            setTimeout(() => {
                if (confirm('Deseja ver suas reservas?')) {
                    Utils.redirect('reservas.html');
                }
            }, 2000);
        } else {
            Utils.showAlert(response.message, 'error');
        }
    } catch (error) {
        Utils.showAlert('Erro ao fazer reserva: ' + error.message, 'error');
    }
}

// Função para filtrar viagens (pode ser implementada futuramente)
function filtrarViagens(filtro) {
    // Implementar filtros por destino, data, etc.
    console.log('Filtrar viagens:', filtro);
}

// Função para ordenar viagens
function ordenarViagens(criterio) {
    // Implementar ordenação por data, preço, etc.
    console.log('Ordenar viagens:', criterio);
}

// Exportar funções para uso global
window.reservarViagem = reservarViagem;
window.filtrarViagens = filtrarViagens;
window.ordenarViagens = ordenarViagens;
