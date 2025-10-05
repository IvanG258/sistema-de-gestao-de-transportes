// Gerenciador da página de reservas
document.addEventListener('DOMContentLoaded', async function() {
    // Verificar se usuário está logado
    if (!AppState.isLoggedIn) {
        Utils.showAlert('Você precisa fazer login para ver suas reservas', 'warning');
        Utils.redirect('login.html', 2000);
        return;
    }

    await loadReservas();
});

async function loadReservas() {
    const loadingContainer = document.getElementById('loadingContainer');
    const reservasContainer = document.getElementById('reservasContainer');
    const noReservasMessage = document.getElementById('noReservasMessage');

    try {
        // Mostrar loading
        loadingContainer.classList.remove('hidden');
        reservasContainer.classList.add('hidden');
        noReservasMessage.classList.add('hidden');

        const response = await Utils.request(`${API_BASE_URL}/reservas.php`);

        if (response.success && response.reservas.length > 0) {
            renderReservas(response.reservas);
            reservasContainer.classList.remove('hidden');
        } else {
            noReservasMessage.classList.remove('hidden');
        }
    } catch (error) {
        Utils.showAlert('Erro ao carregar reservas: ' + error.message, 'error');
        noReservasMessage.classList.remove('hidden');
    } finally {
        loadingContainer.classList.add('hidden');
    }
}

function renderReservas(reservas) {
    const container = document.getElementById('reservasContainer');
    container.innerHTML = '';

    reservas.forEach(reserva => {
        const reservaCard = createReservaCard(reserva);
        container.appendChild(reservaCard);
    });
}

function createReservaCard(reserva) {
    const card = document.createElement('div');
    card.className = 'viagem-card';
    
    const dataReserva = Utils.formatDate(reserva.data_reserva);
    const dataPartida = Utils.formatRelativeDate(reserva.data_partida);
    const dataPartidaCompleta = Utils.formatDate(reserva.data_partida);
    
    // Determinar cor do status
    let statusBadge = '';
    switch (reserva.status) {
        case 'Aguardando Confirmação':
            statusBadge = '<span class="badge badge-warning">Aguardando Confirmação</span>';
            break;
        case 'Confirmada':
            statusBadge = '<span class="badge badge-success">Confirmada</span>';
            break;
        case 'Cancelada':
            statusBadge = '<span class="badge badge-error">Cancelada</span>';
            break;
        default:
            statusBadge = '<span class="badge badge-info">' + reserva.status + '</span>';
    }

    // Criar lista de terminais intermediários
    let terminaisHtml = '';
    if (reserva.terminais_intermediarios && reserva.terminais_intermediarios.length > 0) {
        const terminaisList = reserva.terminais_intermediarios
            .map(terminal => `<span class="terminal-badge">${terminal.nome_terminal}</span>`)
            .join('');
        
        terminaisHtml = `
            <div class="terminais">
                <div class="terminais-title">Paradas intermediárias:</div>
                <div class="terminais-list">${terminaisList}</div>
            </div>
        `;
    }

    // Criar lista de passageiros
    let passageirosHtml = '';
    if (reserva.passageiros && reserva.passageiros.length > 0) {
        const passageirosList = reserva.passageiros
            .map(passageiro => `
                <div style="display: flex; justify-content: space-between; align-items: center; padding: 0.5rem; background: var(--background-color); border-radius: 6px; margin-bottom: 0.5rem;">
                    <div>
                        <strong>${passageiro.nome}</strong>
                        <div style="font-size: 0.875rem; color: var(--text-secondary);">BI: ${passageiro.bi}</div>
                    </div>
                    <span class="badge badge-info">${passageiro.tipo_passageiro}</span>
                </div>
            `)
            .join('');
        
        passageirosHtml = `
            <div style="margin: 1rem 0;">
                <div style="font-weight: 600; color: var(--text-primary); margin-bottom: 0.5rem;">Passageiros:</div>
                ${passageirosList}
            </div>
        `;
    }

    // Verificar se pode cancelar
    const podeCancelar = reserva.status === 'Aguardando Confirmação';
    const dataPartidaObj = new Date(reserva.data_partida);
    const agora = new Date();
    const jaPartiu = dataPartidaObj < agora;

    card.innerHTML = `
        <div class="viagem-header">
            <div>
                <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.5rem;">
                    <span style="font-size: 1.25rem; font-weight: 600;">Reserva #${reserva.id}</span>
                    ${statusBadge}
                </div>
                <div class="viagem-destino">🚌 ${reserva.destino}</div>
                <div style="color: var(--text-secondary); font-size: 0.875rem;">
                    Partida: ${dataPartida}
                </div>
            </div>
            <div style="text-align: right; color: var(--text-secondary); font-size: 0.875rem;">
                <div>Reservado em:</div>
                <div>${dataReserva}</div>
            </div>
        </div>

        <div class="viagem-info">
            <div class="info-item">
                <span class="info-icon">📅</span>
                <span>${dataPartidaCompleta}</span>
            </div>
            <div class="info-item">
                <span class="info-icon">🚐</span>
                <span>${reserva.tipo_transporte} (${reserva.matricula})</span>
            </div>
            <div class="info-item">
                <span class="info-icon">🔧</span>
                <span>Estado: ${reserva.estado}</span>
            </div>
            ${reserva.observacoes ? `
            <div class="info-item">
                <span class="info-icon">📝</span>
                <span>${reserva.observacoes}</span>
            </div>
            ` : ''}
        </div>

        ${terminaisHtml}
        ${passageirosHtml}

        <div style="margin-top: 1.5rem; padding-top: 1rem; border-top: 1px solid var(--border-color);">
            ${reserva.status === 'Aguardando Confirmação' ? `
                <div class="alert alert-info" style="margin-bottom: 1rem;">
                    <span>ℹ️</span>
                    <div>
                        <strong>Próximos passos:</strong> Apresente-se no terminal físico com documento de identidade para confirmar sua reserva e efetuar o pagamento.
                    </div>
                </div>
            ` : ''}
            
            ${reserva.status === 'Confirmada' ? `
                <div class="alert alert-success" style="margin-bottom: 1rem;">
                    <span>✅</span>
                    <div>
                        <strong>Reserva confirmada!</strong> Chegue ao terminal pelo menos 30 minutos antes da partida.
                    </div>
                </div>
            ` : ''}

            ${reserva.status === 'Cancelada' ? `
                <div class="alert alert-error" style="margin-bottom: 1rem;">
                    <span>❌</span>
                    <div>
                        <strong>Reserva cancelada.</strong> Esta reserva foi cancelada e não é mais válida.
                    </div>
                </div>
            ` : ''}

            <div style="display: flex; justify-content: space-between; align-items: center;">
                <div style="color: var(--text-secondary); font-size: 0.875rem;">
                    ${jaPartiu ? 
                        '<strong>Esta viagem já partiu</strong>' : 
                        `<strong>Partida em:</strong> ${dataPartida}`
                    }
                </div>
                <div style="display: flex; gap: 0.5rem;">
                    ${podeCancelar && !jaPartiu ? `
                        <button class="btn btn-danger" onclick="cancelarReserva(${reserva.id})" style="font-size: 0.875rem; padding: 0.5rem 1rem;">
                            Cancelar Reserva
                        </button>
                    ` : ''}
                    <a href="viagens.html" class="btn btn-outline" style="font-size: 0.875rem; padding: 0.5rem 1rem;">
                        Ver Mais Viagens
                    </a>
                </div>
            </div>
        </div>
    `;

    return card;
}

async function cancelarReserva(reservaId) {
    // Confirmar cancelamento
    if (!confirm('Tem certeza que deseja cancelar esta reserva? Esta ação não pode ser desfeita.')) {
        return;
    }

    try {
        const response = await Utils.request(`${API_BASE_URL}/reservas.php?id=${reservaId}`, {
            method: 'DELETE'
        });

        if (response.success) {
            Utils.showAlert(response.message, 'success');
            
            // Recarregar reservas
            await loadReservas();
        } else {
            Utils.showAlert(response.message, 'error');
        }
    } catch (error) {
        Utils.showAlert('Erro ao cancelar reserva: ' + error.message, 'error');
    }
}

// Função para filtrar reservas por status
function filtrarReservas(status) {
    const cards = document.querySelectorAll('.viagem-card');
    
    cards.forEach(card => {
        if (status === 'todas') {
            card.style.display = 'block';
        } else {
            const badge = card.querySelector('.badge');
            const cardStatus = badge ? badge.textContent.trim() : '';
            
            if (cardStatus.toLowerCase().includes(status.toLowerCase())) {
                card.style.display = 'block';
            } else {
                card.style.display = 'none';
            }
        }
    });
}

// Exportar funções para uso global
window.cancelarReserva = cancelarReserva;
window.filtrarReservas = filtrarReservas;
