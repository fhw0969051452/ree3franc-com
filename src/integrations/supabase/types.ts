export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      channel_comments: {
        Row: {
          attachment_kind: string | null
          attachment_url: string | null
          author_name: string | null
          body: string
          created_at: string
          id: string
          item_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attachment_kind?: string | null
          attachment_url?: string | null
          author_name?: string | null
          body?: string
          created_at?: string
          id?: string
          item_id: string
          user_id: string
        }
        Update: {
          attachment_kind?: string | null
          attachment_url?: string | null
          author_name?: string | null
          body?: string
          created_at?: string
          id?: string
          item_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "channel_comments_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "channel_items"
            referencedColumns: ["id"]
          },
        ]
      }
      channel_import_runs: {
        Row: {
          completed_at: string | null
          day: string
          report: Json | null
          started_at: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          day: string
          report?: Json | null
          started_at?: string
        }
        Update: {
          completed_at?: string | null
          day?: string
          report?: Json | null
          started_at?: string
        }
        Relationships: []
      }
      channel_items: {
        Row: {
          channel_id: string | null
          created_at: string
          description: string | null
          duration_sec: number | null
          id: string
          imported_at: string | null
          kind: string
          media_url: string
          poster_url: string | null
          published_at: string
          source_video_id: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          channel_id?: string | null
          created_at?: string
          description?: string | null
          duration_sec?: number | null
          id?: string
          imported_at?: string | null
          kind?: string
          media_url: string
          poster_url?: string | null
          published_at?: string
          source_video_id?: string | null
          title: string
        }
        Update: {
          channel_id?: string | null
          created_at?: string
          description?: string | null
          duration_sec?: number | null
          id?: string
          imported_at?: string | null
          kind?: string
          media_url?: string
          poster_url?: string | null
          published_at?: string
          source_video_id?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "channel_items_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: false
            referencedRelation: "social_channels"
            referencedColumns: ["id"]
          },
        ]
      }
      channel_reactions: {
        Row: {
          created_at: string
          item_id: string
          user_id: string
          value: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          item_id: string
          user_id: string
          value: number
        }
        Update: {
          created_at?: string
          item_id?: string
          user_id?: string
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "channel_reactions_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "channel_items"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_catalog_items: {
        Row: {
          id: string
          imported_at: string
          payload: NonNullable<Json>
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id: string
          imported_at?: string
          payload?: NonNullable<Json>
          title: string
          updated_at?: string
        }
        Update: {
          id?: string
          imported_at?: string
          payload?: NonNullable<Json>
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      daily_catalog_runs: {
        Row: {
          completed_at: string | null
          day: string
          report: NonNullable<Json>
          started_at: string
          status: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          day: string
          report?: NonNullable<Json>
          started_at?: string
          status?: string
        }
        Update: {
          completed_at?: string | null
          day?: string
          report?: NonNullable<Json>
          started_at?: string
          status?: string
        }
        Relationships: []
      }
      email_send_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          message_id: string | null
          metadata: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email?: string
          status?: string
          template_name?: string
        }
        Relationships: []
      }
      email_send_state: {
        Row: {
          auth_email_ttl_minutes: number
          batch_size: number
          id: number
          retry_after_until: string | null
          send_delay_ms: number
          transactional_email_ttl_minutes: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Update: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_unsubscribe_tokens: {
        Row: {
          created_at: string
          email: string
          id: string
          token: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          token: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          token?: string
          used_at?: string | null
        }
        Relationships: []
      }
      imported_videos: {
        Row: {
          created_at: string
          description: string | null
          episode: string | null
          external_id: string | null
          id: string
          is_recent: boolean
          position: number
          published_at: string | null
          source: string
          thumbnail_url: string | null
          title: string
          updated_at: string
          video_url: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          episode?: string | null
          external_id?: string | null
          id?: string
          is_recent?: boolean
          position?: number
          published_at?: string | null
          source: string
          thumbnail_url?: string | null
          title: string
          updated_at?: string
          video_url: string
        }
        Update: {
          created_at?: string
          description?: string | null
          episode?: string | null
          external_id?: string | null
          id?: string
          is_recent?: boolean
          position?: number
          published_at?: string | null
          source?: string
          thumbnail_url?: string | null
          title?: string
          updated_at?: string
          video_url?: string
        }
        Relationships: []
      }
      imported_videos_backup: {
        Row: {
          backed_up_at: string
          backup_id: number
          created_at: string
          description: string | null
          episode: string | null
          external_id: string | null
          id: string
          is_recent: boolean
          position: number
          published_at: string | null
          source: string
          thumbnail_url: string | null
          title: string
          updated_at: string
          video_url: string
        }
        ComputedFields: never
        Insert: {
          backed_up_at?: string
          backup_id?: number
          created_at?: string
          description?: string | null
          episode?: string | null
          external_id?: string | null
          id?: string
          is_recent?: boolean
          position?: number
          published_at?: string | null
          source: string
          thumbnail_url?: string | null
          title: string
          updated_at?: string
          video_url: string
        }
        Update: {
          backed_up_at?: string
          backup_id?: number
          created_at?: string
          description?: string | null
          episode?: string | null
          external_id?: string | null
          id?: string
          is_recent?: boolean
          position?: number
          published_at?: string | null
          source?: string
          thumbnail_url?: string | null
          title?: string
          updated_at?: string
          video_url?: string
        }
        Relationships: []
      }
      manual_hub_announcements: {
        Row: {
          ambience: string
          created_at: string
          created_by: string | null
          end_time: string | null
          hub_type: string
          id: string
          is_enabled: boolean
          language: string
          message: string
          place: string
          priority: number
          scheduled_date: string | null
          start_time: string | null
          title: string
          updated_at: string
          voice_id: string
        }
        ComputedFields: never
        Insert: {
          ambience?: string
          created_at?: string
          created_by?: string | null
          end_time?: string | null
          hub_type: string
          id?: string
          is_enabled?: boolean
          language?: string
          message: string
          place: string
          priority?: number
          scheduled_date?: string | null
          start_time?: string | null
          title: string
          updated_at?: string
          voice_id?: string
        }
        Update: {
          ambience?: string
          created_at?: string
          created_by?: string | null
          end_time?: string | null
          hub_type?: string
          id?: string
          is_enabled?: boolean
          language?: string
          message?: string
          place?: string
          priority?: number
          scheduled_date?: string | null
          start_time?: string | null
          title?: string
          updated_at?: string
          voice_id?: string
        }
        Relationships: []
      }
      media_library: {
        Row: {
          alt_text: string | null
          created_at: string
          file_name: string
          file_size: number | null
          file_type: string
          file_url: string
          id: string
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          alt_text?: string | null
          created_at?: string
          file_name: string
          file_size?: number | null
          file_type: string
          file_url: string
          id?: string
          uploaded_by?: string | null
        }
        Update: {
          alt_text?: string | null
          created_at?: string
          file_name?: string
          file_size?: number | null
          file_type?: string
          file_url?: string
          id?: string
          uploaded_by?: string | null
        }
        Relationships: []
      }
      music_tracks: {
        Row: {
          artist: string | null
          created_at: string
          duration_sec: number
          genre: string
          id: string
          is_published: boolean
          source: string
          title: string
          updated_at: string
          uploaded_by: string | null
          url: string
        }
        ComputedFields: never
        Insert: {
          artist?: string | null
          created_at?: string
          duration_sec?: number
          genre?: string
          id?: string
          is_published?: boolean
          source?: string
          title: string
          updated_at?: string
          uploaded_by?: string | null
          url: string
        }
        Update: {
          artist?: string | null
          created_at?: string
          duration_sec?: number
          genre?: string
          id?: string
          is_published?: boolean
          source?: string
          title?: string
          updated_at?: string
          uploaded_by?: string | null
          url?: string
        }
        Relationships: []
      }
      news_cache: {
        Row: {
          key: string
          payload: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          key: string
          payload: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          key?: string
          payload?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
      order_items: {
        Row: {
          category: string | null
          created_at: string
          id: string
          name: string
          order_id: string
          product_id: string
          quantity: number
          unit_price_cents: number
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string
          id?: string
          name: string
          order_id: string
          product_id: string
          quantity?: number
          unit_price_cents?: number
        }
        Update: {
          category?: string | null
          created_at?: string
          id?: string
          name?: string
          order_id?: string
          product_id?: string
          quantity?: number
          unit_price_cents?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          carrier: string | null
          created_at: string
          currency: string
          delivered_at: string | null
          id: string
          reference: string
          shipped_at: string | null
          shipping_address: string | null
          shipping_city: string | null
          shipping_country: string | null
          shipping_name: string | null
          shipping_postal_code: string | null
          status: string
          total_cents: number
          tracking_number: string | null
          tracking_url: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          carrier?: string | null
          created_at?: string
          currency?: string
          delivered_at?: string | null
          id?: string
          reference?: string
          shipped_at?: string | null
          shipping_address?: string | null
          shipping_city?: string | null
          shipping_country?: string | null
          shipping_name?: string | null
          shipping_postal_code?: string | null
          status?: string
          total_cents?: number
          tracking_number?: string | null
          tracking_url?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          carrier?: string | null
          created_at?: string
          currency?: string
          delivered_at?: string | null
          id?: string
          reference?: string
          shipped_at?: string | null
          shipping_address?: string | null
          shipping_city?: string | null
          shipping_country?: string | null
          shipping_name?: string | null
          shipping_postal_code?: string | null
          status?: string
          total_cents?: number
          tracking_number?: string | null
          tracking_url?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      pages: {
        Row: {
          content: Json | null
          created_at: string
          created_by: string | null
          id: string
          is_published: boolean | null
          meta_description: string | null
          slug: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          content?: Json | null
          created_at?: string
          created_by?: string | null
          id?: string
          is_published?: boolean | null
          meta_description?: string | null
          slug: string
          title: string
          updated_at?: string
        }
        Update: {
          content?: Json | null
          created_at?: string
          created_by?: string | null
          id?: string
          is_published?: boolean | null
          meta_description?: string | null
          slug?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      partners: {
        Row: {
          created_at: string
          description: string | null
          id: string
          image_url: string | null
          is_affiliate: boolean
          is_hidden: boolean
          logo_url: string | null
          name: string
          position: number
          updated_at: string
          url: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_affiliate?: boolean
          is_hidden?: boolean
          logo_url?: string | null
          name: string
          position?: number
          updated_at?: string
          url: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_affiliate?: boolean
          is_hidden?: boolean
          logo_url?: string | null
          name?: string
          position?: number
          updated_at?: string
          url?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          account_paused: boolean
          avatar_url: string | null
          bio: string | null
          created_at: string
          display_name: string | null
          favorite_genre: string | null
          id: string
          phone: string | null
          shipping_address: string | null
          shipping_city: string | null
          shipping_country: string | null
          shipping_postal_code: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_paused?: boolean
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          display_name?: string | null
          favorite_genre?: string | null
          id: string
          phone?: string | null
          shipping_address?: string | null
          shipping_city?: string | null
          shipping_country?: string | null
          shipping_postal_code?: string | null
          updated_at?: string
        }
        Update: {
          account_paused?: boolean
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          display_name?: string | null
          favorite_genre?: string | null
          id?: string
          phone?: string | null
          shipping_address?: string | null
          shipping_city?: string | null
          shipping_country?: string | null
          shipping_postal_code?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      shop_benefit_codes: {
        Row: {
          active: boolean
          balance_cents: number
          code_hash: string
          created_at: string
          discount_type: string | null
          discount_value: number | null
          expires_at: string | null
          id: string
          kind: string
          max_redemptions: number | null
          minimum_order_cents: number
          owner_user_id: string | null
          redemption_count: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          balance_cents?: number
          code_hash: string
          created_at?: string
          discount_type?: string | null
          discount_value?: number | null
          expires_at?: string | null
          id?: string
          kind: string
          max_redemptions?: number | null
          minimum_order_cents?: number
          owner_user_id?: string | null
          redemption_count?: number
        }
        Update: {
          active?: boolean
          balance_cents?: number
          code_hash?: string
          created_at?: string
          discount_type?: string | null
          discount_value?: number | null
          expires_at?: string | null
          id?: string
          kind?: string
          max_redemptions?: number | null
          minimum_order_cents?: number
          owner_user_id?: string | null
          redemption_count?: number
        }
        Relationships: []
      }
      shop_benefit_redemptions: {
        Row: {
          amount_cents: number
          benefit_id: string
          created_at: string
          id: string
          kind: string
          order_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          benefit_id: string
          created_at?: string
          id?: string
          kind: string
          order_id: string
          status: string
        }
        Update: {
          amount_cents?: number
          benefit_id?: string
          created_at?: string
          id?: string
          kind?: string
          order_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "shop_benefit_redemptions_benefit_id_fkey"
            columns: ["benefit_id"]
            isOneToOne: false
            referencedRelation: "shop_benefit_codes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shop_benefit_redemptions_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "shop_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      shop_orders: {
        Row: {
          cancel_token_hash: string | null
          coupon_discount_cents: number
          created_at: string
          currency: string
          customer: NonNullable<Json>
          gift_card_discount_cents: number
          id: string
          lines: NonNullable<Json>
          note: string | null
          payment: string
          provider_ref: string | null
          status: string
          subtotal: number
          total: number
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          cancel_token_hash?: string | null
          coupon_discount_cents?: number
          created_at?: string
          currency?: string
          customer: NonNullable<Json>
          gift_card_discount_cents?: number
          id: string
          lines: NonNullable<Json>
          note?: string | null
          payment: string
          provider_ref?: string | null
          status?: string
          subtotal?: number
          total: number
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          cancel_token_hash?: string | null
          coupon_discount_cents?: number
          created_at?: string
          currency?: string
          customer?: NonNullable<Json>
          gift_card_discount_cents?: number
          id?: string
          lines?: NonNullable<Json>
          note?: string | null
          payment?: string
          provider_ref?: string | null
          status?: string
          subtotal?: number
          total?: number
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      shop_products: {
        Row: {
          created_at: string
          data: NonNullable<Json>
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data: NonNullable<Json>
          id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          data?: NonNullable<Json>
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      shop_settings: {
        Row: {
          key: string
          updated_at: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          value: NonNullable<Json>
        }
        Update: {
          key?: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      site_appearance: {
        Row: {
          id: string
          updated_at: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          id: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Update: {
          id?: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      social_channels: {
        Row: {
          audience: string
          avatar_url: string | null
          banner_url: string | null
          content_kind: string
          created_at: string
          description: string | null
          id: string
          import_enabled: boolean
          last_import_at: string | null
          name: string
          platform: string
          position: number
          profile: NonNullable<Json>
          url: string
        }
        ComputedFields: never
        Insert: {
          audience?: string
          avatar_url?: string | null
          banner_url?: string | null
          content_kind?: string
          created_at?: string
          description?: string | null
          id?: string
          import_enabled?: boolean
          last_import_at?: string | null
          name: string
          platform?: string
          position?: number
          profile?: NonNullable<Json>
          url: string
        }
        Update: {
          audience?: string
          avatar_url?: string | null
          banner_url?: string | null
          content_kind?: string
          created_at?: string
          description?: string | null
          id?: string
          import_enabled?: boolean
          last_import_at?: string | null
          name?: string
          platform?: string
          position?: number
          profile?: NonNullable<Json>
          url?: string
        }
        Relationships: []
      }
      suppressed_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: Json | null
          reason: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          metadata?: Json | null
          reason: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          metadata?: Json | null
          reason?: string
        }
        Relationships: []
      }
      theme_news_articles: {
        Row: {
          article: NonNullable<Json>
          created_at: string
          link: string
          published_at: string | null
          theme_id: string
        }
        ComputedFields: never
        Insert: {
          article: NonNullable<Json>
          created_at?: string
          link: string
          published_at?: string | null
          theme_id: string
        }
        Update: {
          article?: NonNullable<Json>
          created_at?: string
          link?: string
          published_at?: string | null
          theme_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      youtube_blacklist: {
        Row: {
          created_at: string
          id: string
          kind: string
          reason: string | null
          value: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind: string
          reason?: string | null
          value: string
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          reason?: string | null
          value?: string
        }
        Relationships: []
      }
      youtube_manga_videos: {
        Row: {
          channel_title: string | null
          created_at: string
          description: string | null
          duration_sec: number
          is_hidden: boolean
          published_at: string
          thumbnail: string | null
          title: string
          updated_at: string
          video_id: string
          view_count: number
          vision_checked: boolean
          vision_verdict: string | null
        }
        ComputedFields: never
        Insert: {
          channel_title?: string | null
          created_at?: string
          description?: string | null
          duration_sec?: number
          is_hidden?: boolean
          published_at: string
          thumbnail?: string | null
          title: string
          updated_at?: string
          video_id: string
          view_count?: number
          vision_checked?: boolean
          vision_verdict?: string | null
        }
        Update: {
          channel_title?: string | null
          created_at?: string
          description?: string | null
          duration_sec?: number
          is_hidden?: boolean
          published_at?: string
          thumbnail?: string | null
          title?: string
          updated_at?: string
          video_id?: string
          view_count?: number
          vision_checked?: boolean
          vision_verdict?: string | null
        }
        Relationships: []
      }
      youtube_manga_videos_backup: {
        Row: {
          backed_up_at: string
          backup_id: number
          channel_title: string | null
          created_at: string
          description: string | null
          duration_sec: number
          is_hidden: boolean
          published_at: string
          thumbnail: string | null
          title: string
          updated_at: string
          video_id: string
          view_count: number
          vision_checked: boolean
          vision_verdict: string | null
        }
        ComputedFields: never
        Insert: {
          backed_up_at?: string
          backup_id?: number
          channel_title?: string | null
          created_at?: string
          description?: string | null
          duration_sec?: number
          is_hidden?: boolean
          published_at: string
          thumbnail?: string | null
          title: string
          updated_at?: string
          video_id: string
          view_count?: number
          vision_checked?: boolean
          vision_verdict?: string | null
        }
        Update: {
          backed_up_at?: string
          backup_id?: number
          channel_title?: string | null
          created_at?: string
          description?: string | null
          duration_sec?: number
          is_hidden?: boolean
          published_at?: string
          thumbnail?: string | null
          title?: string
          updated_at?: string
          video_id?: string
          view_count?: number
          vision_checked?: boolean
          vision_verdict?: string | null
        }
        Relationships: []
      }
      youtube_sync_state: {
        Row: {
          key: string
          last_published_at: string | null
          last_run_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          key: string
          last_published_at?: string | null
          last_run_at?: string
          updated_at?: string
        }
        Update: {
          key?: string
          last_published_at?: string | null
          last_run_at?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      claim_channel_import: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      claim_daily_catalog: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      claim_shop_gift_card: { Args: { p_code_hash: string }; Returns: Json }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_published_background_file: {
        Args: { _name: string }
        Returns: boolean
      }
      is_published_comment_image: { Args: { _name: string }; Returns: boolean }
      prepare_shop_checkout: {
        Args: {
          p_coupon_hash?: string
          p_gift_card_hash?: string
          p_gift_card_id?: string
          p_order: Json
          p_user_id: string
        }
        Returns: Json
      }
      sync_secret_header_value: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "moderator", "user"],
    },
  },
} as const
