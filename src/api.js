/**
 * 5sim.net API 服务层
 * 通过 Vite proxy 代理解决 CORS 问题
 */

const BASE_URL = '/api/v1'

function validateToken(token) {
    if (typeof token !== 'string' || token.trim().length === 0) {
        throw new Error('API Token 不能为空')
    }
}

/**
 * 购买号码
 * @param {string} token - API Bearer Token
 * @param {string} country - 国家
 * @param {string} operator - 运营商
 * @param {string} product - 产品
 * @returns {Promise<Object>} 订单信息，包含 id, phone, status 等
 */
export async function buyNumber(token, country, operator, product) {
    validateToken(token)

    const response = await fetch(
        `${BASE_URL}/user/buy/activation/${encodeURIComponent(country)}/${encodeURIComponent(operator)}/${encodeURIComponent(product)}`,
        {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Accept': 'application/json'
            }
        }
    )

    if (!response.ok) {
        const text = await response.text()
        throw new Error(`购买号码失败 (${response.status}): ${text}`)
    }

    return response.json()
}

/**
 * 取消订单
 * @param {string} token - API Bearer Token
 * @param {number} orderId - 订单 ID
 * @returns {Promise<Object>} 取消后的订单信息
 */
export async function cancelOrder(token, orderId) {
    validateToken(token)

    const numericId = Number(orderId)
    if (!Number.isInteger(numericId) || numericId <= 0) {
        throw new Error('无效的订单 ID')
    }

    const response = await fetch(
        `${BASE_URL}/user/cancel/${numericId}`,
        {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Accept': 'application/json'
            }
        }
    )

    if (!response.ok) {
        const text = await response.text()
        throw new Error(`取消订单失败 (${response.status}): ${text}`)
    }

    return response.json()
}
