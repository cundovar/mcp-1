import axios from 'axios';

class SymfonyClient {
  constructor(baseUrl, token = null) {
    this.baseUrl =
      baseUrl ||
      process.env.SYMFONY_API_BASE_URL ||
      'http://localhost:8080';

    this.token = token || process.env.SYMFONY_API_TOKEN;

    this.client = axios.create({
      baseURL: this.baseUrl,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
    });

    if (this.token) {
      // Support both Bearer token (JWT) and X-API-KEY
      this.client.defaults.headers.common['Authorization'] = `Bearer ${this.token}`;
      this.client.defaults.headers.common['X-API-KEY'] = this.token;
    }
  }

  setToken(token) {
    this.token = token;
    this.client.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  }

  // ============ CATEGORIES ============
  async listCategories() {
    const response = await this.client.get('/api/admin/categories');
    return response.data;
  }

  async getCategory(id) {
    const response = await this.client.get(`/api/admin/categories/${id}`);
    return response.data;
  }

  async createCategory(data) {
    const response = await this.client.post('/api/admin/categories', data);
    return response.data;
  }

  async updateCategory(id, data) {
    const response = await this.client.put(`/api/admin/categories/${id}`, data);
    return response.data;
  }

  async deleteCategory(id) {
    const response = await this.client.delete(`/api/admin/categories/${id}`);
    return response.data;
  }

  // ============ MENUS ============
  async listMenus(filters = {}) {
    const params = new URLSearchParams();
    if (filters?.category_id) params.append('category_id', filters.category_id);
    const query = params.toString() ? `?${params.toString()}` : '';
    const response = await this.client.get(`/api/menus${query}`);
    return response.data;
  }

  async getMenu(id) {
    const response = await this.client.get(`/api/menus/${id}`);
    return response.data;
  }

  async createMenu(data) {
    const response = await this.client.post('/api/admin/menus', data);
    return response.data;
  }

  async updateMenu(id, data) {
    const response = await this.client.put(`/api/admin/menus/${id}`, data);
    return response.data;
  }

  async deleteMenu(id) {
    const response = await this.client.delete(`/api/admin/menus/${id}`);
    return response.data;
  }

  // ============ PAGES ============
  async listPages(filters = {}) {
    const params = new URLSearchParams();
    if (filters?.menu_id) params.append('menu_id', filters.menu_id);
    const query = params.toString() ? `?${params.toString()}` : '';
    const response = await this.client.get(`/api/admin/pages${query}`);
    return response.data;
  }

  async getPage(id) {
    const response = await this.client.get(`/api/admin/pages/${id}`);
    return response.data;
  }

  async createPage(data) {
    const response = await this.client.post('/api/admin/pages', data);
    return response.data;
  }

  async updatePage(id, data) {
    const response = await this.client.put(`/api/admin/pages/${id}`, data);
    return response.data;
  }

  async deletePage(id) {
    const response = await this.client.delete(`/api/admin/pages/${id}`);
    return response.data;
  }

  // ============ PAGE CONTENTS ============
  async listPageContents(filters = {}) {
    const params = new URLSearchParams();
    if (filters?.page_id) params.append('page_id', filters.page_id);
    if (filters?.type) params.append('type', filters.type);
    const query = params.toString() ? `?${params.toString()}` : '';
    const response = await this.client.get(`/api/admin/page-contents${query}`);
    return response.data;
  }

  async getPageContent(id) {
    const response = await this.client.get(`/api/admin/page-contents/${id}`);
    return response.data;
  }

  async createPageContent(data) {
    const response = await this.client.post('/api/admin/page-contents', data);
    return response.data;
  }

  async updatePageContent(id, data) {
    const response = await this.client.put(`/api/admin/page-contents/${id}`, data);
    return response.data;
  }

  async deletePageContent(id) {
    const response = await this.client.delete(`/api/admin/page-contents/${id}`);
    return response.data;
  }

  // ============ QCM ============
  async listQcm(filters = {}) {
    let endpoint = '/api/qcm';

    if (filters?.language) {
      endpoint = `/api/qcm/language/${filters.language}`;
    } else if (filters?.difficulty) {
      endpoint = `/api/qcm/difficulty/${filters.difficulty}`;
    }

    const params = new URLSearchParams();
    if (filters?.limit) params.append('limit', filters.limit);
    const query = params.toString() ? `?${params.toString()}` : '';

    const response = await this.client.get(`${endpoint}${query}`);
    return response.data;
  }

  async getQcm(id) {
    const response = await this.client.get(`/api/qcm/${id}`);
    return response.data;
  }

  async createQcm(data) {
    const response = await this.client.post('/api/admin/qcm', data);
    return response.data;
  }

  async updateQcm(id, data) {
    const response = await this.client.put(`/api/admin/qcm/${id}`, data);
    return response.data;
  }

  async deleteQcm(id) {
    const response = await this.client.delete(`/api/admin/qcm/${id}`);
    return response.data;
  }

  // ============ SEARCH ============
  async search(query, type = 'all', limit = 20) {
    const params = new URLSearchParams({ q: query, type, limit });
    const response = await this.client.get(`/api/search?${params.toString()}`);
    return response.data;
  }

  // ============ STRUCTURE & STATS ============
  async getStructure(options = {}) {
    const params = new URLSearchParams();
    if (options?.include_contents) params.append('include_contents', 'true');
    if (options?.category_id) params.append('category_id', options.category_id);
    const query = params.toString() ? `?${params.toString()}` : '';
    const response = await this.client.get(`/api/structure${query}`);
    return response.data;
  }

  async getStats() {
    const response = await this.client.get('/api/stats');
    return response.data;
  }

  // ============ BULK OPERATIONS ============
  async createCourseStructure(data) {
    const category = await this.createCategory(data.category);
    const categoryId = category.id;

    const result = {
      category,
      menus: [],
    };

    for (const menuData of data.menus || []) {
      const menu = await this.createMenu({
        label: menuData.label,
        categoryId,
      });

      const pages = [];
      for (const pageData of menuData.pages || []) {
        const page = await this.createPage({
          slug: pageData.slug,
          menusId: menu.id,
        });
        pages.push(page);
      }

      result.menus.push({ ...menu, pages });
    }

    return result;
  }
}

export default SymfonyClient;
