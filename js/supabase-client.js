/* ============================================
   SIMULADOR INSTAGRAM — SUPABASE CLIENT
   ============================================ */

(function () {
  'use strict';

  // Estos valores deben ser reemplazados con los de tu proyecto de Supabase
  const SUPABASE_URL = 'https://vaxdknieunyqjrjczwlw.supabase.co'; 
  const SUPABASE_KEY = 'sb_publishable_bxrCdndKiBE6utEZPDOYUw_X6GA8cpc'; 

  let supabase = null;

  if (SUPABASE_URL && SUPABASE_KEY) {
    supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
    console.log('[Supabase] Cliente inicializado ✓');
  } else {
    console.warn('[Supabase] Credenciales faltantes. Usando almacenamiento local únicamente.');
  }

  const SupabaseClient = {
    get client() { return supabase; },

    /**
     * Sube un archivo al bucket 'media' y retorna la URL pública
     */
    async uploadFile(file) {
      if (!this.isReady()) return null;

      try {
        const fileExt = file.name.split('.').pop();
        const fileName = `${Math.random().toString(36).substring(2)}.${fileExt}`;
        const filePath = `uploads/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from('media')
          .upload(filePath, file);

        if (uploadError) throw uploadError;

        const { data } = supabase.storage
          .from('media')
          .getPublicUrl(filePath);

        return data.publicUrl;
      } catch (e) {
        console.error('[Supabase] Error subiendo archivo:', e);
        return null;
      }
    },

    /**
     * Verifica si el cliente está configurado y listo
     */
    isReady() {
      return !!supabase;
    },

    /**
     * Carga el estado inicial desde Supabase o retorna null para usar local
     */
    async loadInitialState() {
      if (!this.isReady()) return null;

      try {
        console.log('[Supabase] Cargando datos desde la nube...');
        
        // 1. Cargar Perfil
        const { data: profileData, error: pError } = await supabase
          .from('profiles')
          .select('*')
          .limit(1)
          .single();
        
        if (pError) throw pError;

        // 2. Cargar Posts con su media
        const { data: postsData, error: postError } = await supabase
          .from('posts')
          .select(`
            *,
            media:post_media(*)
          `)
          .order('created_at', { ascending: false });

        if (postError) throw postError;

        // 3. Cargar Reels
        const { data: reelsData, error: reelError } = await supabase
          .from('reels')
          .select('*')
          .order('created_at', { ascending: false });

        if (reelError) throw reelError;

        // Formatear para que coincida con appState
        return {
          profile: {
            username: profileData.username,
            displayName: profileData.display_name,
            bio: profileData.bio,
            category: profileData.category,
            website: profileData.website,
            avatarUrl: profileData.avatar_url,
            isVerified: profileData.is_verified,
            followersCount: profileData.followers_count,
            followingCount: profileData.following_count,
          },
          posts: postsData.map(p => ({
            id: p.id,
            caption: p.caption,
            likes: p.likes,
            createdAt: new Date(p.created_at).getTime(),
            media: p.media.map(m => ({ url: m.url, type: m.type }))
          })),
          reels: reelsData.map(r => ({
            id: r.id,
            url: r.url,
            thumbnail: r.thumbnail,
            caption: r.caption,
            likes: r.likes,
            views: r.views,
            createdAt: new Date(r.created_at).getTime()
          }))
        };
      } catch (e) {
        console.error('[Supabase] Error cargando estado:', e);
        return null;
      }
    },

    /**
     * Sincroniza un cambio específico con Supabase
     */
    async syncChange(type, data) {
      if (!this.isReady()) return;

      console.log(`[Supabase] Sincronizando ${type}...`);
      
      try {
        switch (type) {
          case 'profile': {
            const p = data.profile;
            const { error } = await supabase
              .from('profiles')
              .upsert({
                id: '00000000-0000-0000-0000-000000000001', // ID fijo para el perfil por defecto
                username: p.username,
                display_name: p.displayName,
                bio: p.bio,
                category: p.category,
                website: p.website,
                avatar_url: p.avatarUrl,
                is_verified: p.isVerified,
                followers_count: p.followersCount,
                following_count: p.followingCount,
                updated_at: new Date().toISOString()
              });
            if (error) throw error;
            break;
          }
          case 'post_added': {
            // 1. Insertar el post
            const { error: postError } = await supabase
              .from('posts')
              .insert({
                id: data.id,
                user_id: '00000000-0000-0000-0000-000000000001',
                caption: data.caption,
                likes: data.likes,
                created_at: new Date(data.createdAt).toISOString()
              });
            if (postError) throw postError;

            // 2. Insertar media
            if (data.media && data.media.length > 0) {
              const mediaToInsert = data.media.map((m, i) => ({
                post_id: data.id,
                url: m.url,
                type: m.type,
                media_order: i
              }));
              const { error: mediaError } = await supabase
                .from('post_media')
                .insert(mediaToInsert);
              if (mediaError) throw mediaError;
            }
            break;
          }
          case 'post_deleted': {
            const { error } = await supabase
              .from('posts')
              .delete()
              .eq('id', data.id);
            if (error) throw error;
            break;
          }
          case 'post_updated': {
            const { error } = await supabase
              .from('posts')
              .update({
                caption: data.caption,
                likes: data.likes,
                created_at: new Date(data.createdAt).toISOString()
              })
              .eq('id', data.id);
            if (error) throw error;
            break;
          }
          case 'reel_added': {
            const { error } = await supabase
              .from('reels')
              .insert({
                id: data.id,
                user_id: '00000000-0000-0000-0000-000000000001',
                url: data.url,
                thumbnail: data.thumbnail,
                caption: data.caption,
                likes: data.likes,
                views: data.views,
                created_at: new Date(data.createdAt).toISOString()
              });
            if (error) throw error;
            break;
          }
          case 'reel_updated': {
            const { error } = await supabase
              .from('reels')
              .update({
                caption: data.caption,
                likes: data.likes,
                created_at: new Date(data.createdAt).toISOString()
              })
              .eq('id', data.id);
            if (error) throw error;
            break;
          }
          case 'reel_deleted': {
            const { error } = await supabase
              .from('reels')
              .delete()
              .eq('id', data.id);
            if (error) throw error;
            break;
          }
        }
        console.log(`[Supabase] ${type} sincronizado ✓`);
      } catch (e) {
        console.error(`[Supabase] Error sincronizando ${type}:`, e);
      }
    }
  };

  window.SupabaseService = SupabaseClient;
})();
