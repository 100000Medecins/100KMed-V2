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
      acronymes: {
        Row: {
          categorie: string | null
          created_at: string | null
          definition: string
          description: string | null
          disambiguation: string | null
          id: string
          lien: string | null
          sigle: string
        }
        Insert: {
          categorie?: string | null
          created_at?: string | null
          definition: string
          description?: string | null
          disambiguation?: string | null
          id?: string
          lien?: string | null
          sigle: string
        }
        Update: {
          categorie?: string | null
          created_at?: string | null
          definition?: string
          description?: string | null
          disambiguation?: string | null
          id?: string
          lien?: string | null
          sigle?: string
        }
        Relationships: []
      }
      activity_log: {
        Row: {
          acteur_id: string | null
          acteur_label: string | null
          acteur_type: string | null
          cible_id: string | null
          cible_label: string | null
          cible_type: string | null
          created_at: string
          diff: Json | null
          gravite: string
          id: string
          lu: boolean
          type: string
        }
        Insert: {
          acteur_id?: string | null
          acteur_label?: string | null
          acteur_type?: string | null
          cible_id?: string | null
          cible_label?: string | null
          cible_type?: string | null
          created_at?: string
          diff?: Json | null
          gravite?: string
          id?: string
          lu?: boolean
          type: string
        }
        Update: {
          acteur_id?: string | null
          acteur_label?: string | null
          acteur_type?: string | null
          cible_id?: string | null
          cible_label?: string | null
          cible_type?: string | null
          created_at?: string
          diff?: Json | null
          gravite?: string
          id?: string
          lu?: boolean
          type?: string
        }
        Relationships: []
      }
      annonces: {
        Row: {
          actif: boolean
          contenu: string | null
          created_at: string
          cta_label: string | null
          cta_url: string | null
          date_debut: string
          date_fin: string
          id: string
          ordre: number
          titre: string
          updated_at: string
          variante: string
        }
        Insert: {
          actif?: boolean
          contenu?: string | null
          created_at?: string
          cta_label?: string | null
          cta_url?: string | null
          date_debut: string
          date_fin: string
          id?: string
          ordre?: number
          titre: string
          updated_at?: string
          variante?: string
        }
        Update: {
          actif?: boolean
          contenu?: string | null
          created_at?: string
          cta_label?: string | null
          cta_url?: string | null
          date_debut?: string
          date_fin?: string
          id?: string
          ordre?: number
          titre?: string
          updated_at?: string
          variante?: string
        }
        Relationships: []
      }
      annuaire_affichages_portables: {
        Row: {
          affiche_le: string
          consulte_rpps: string
          id: string
          lecteur_rpps: string
        }
        Insert: {
          affiche_le?: string
          consulte_rpps: string
          id?: string
          lecteur_rpps: string
        }
        Update: {
          affiche_le?: string
          consulte_rpps?: string
          id?: string
          lecteur_rpps?: string
        }
        Relationships: [
          {
            foreignKeyName: "annuaire_affichages_consulte_rpps_fkey"
            columns: ["consulte_rpps"]
            isOneToOne: false
            referencedRelation: "identites_psc"
            referencedColumns: ["rpps"]
          },
          {
            foreignKeyName: "annuaire_affichages_lecteur_rpps_fkey"
            columns: ["lecteur_rpps"]
            isOneToOne: false
            referencedRelation: "identites_psc"
            referencedColumns: ["rpps"]
          },
        ]
      }
      annuaire_oppositions: {
        Row: {
          cree_le: string
          motif: string | null
          rpps: string
        }
        Insert: {
          cree_le?: string
          motif?: string | null
          rpps: string
        }
        Update: {
          cree_le?: string
          motif?: string | null
          rpps?: string
        }
        Relationships: []
      }
      ans_exerce: {
        Row: {
          lot: number
          rpps: string
          site_id: number
        }
        Insert: {
          lot: number
          rpps: string
          site_id: number
        }
        Update: {
          lot?: number
          rpps?: string
          site_id?: number
        }
        Relationships: []
      }
      ans_medecins: {
        Row: {
          civilite: string | null
          lot: number
          nom: string
          nom_recherche: string | null
          prenom: string | null
          rpps: string
          specialite_code: string | null
          specialite_libelle: string | null
        }
        Insert: {
          civilite?: string | null
          lot: number
          nom: string
          nom_recherche?: string | null
          prenom?: string | null
          rpps: string
          specialite_code?: string | null
          specialite_libelle?: string | null
        }
        Update: {
          civilite?: string | null
          lot?: number
          nom?: string
          nom_recherche?: string | null
          prenom?: string | null
          rpps?: string
          specialite_code?: string | null
          specialite_libelle?: string | null
        }
        Relationships: []
      }
      ans_mssante: {
        Row: {
          adresse: string
          lot: number
          rpps: string
        }
        Insert: {
          adresse: string
          lot: number
          rpps: string
        }
        Update: {
          adresse?: string
          lot?: number
          rpps?: string
        }
        Relationships: []
      }
      ans_sites: {
        Row: {
          code_postal: string | null
          commune: string | null
          id: number
          lat: number | null
          lon: number | null
          lot: number
          nom: string | null
          origine: string | null
          telephones: string[]
          voie: string | null
        }
        Insert: {
          code_postal?: string | null
          commune?: string | null
          id: number
          lat?: number | null
          lon?: number | null
          lot: number
          nom?: string | null
          origine?: string | null
          telephones?: string[]
          voie?: string | null
        }
        Update: {
          code_postal?: string | null
          commune?: string | null
          id?: number
          lat?: number | null
          lon?: number | null
          lot?: number
          nom?: string | null
          origine?: string | null
          telephones?: string[]
          voie?: string | null
        }
        Relationships: []
      }
      ans_version: {
        Row: {
          cle: string
          importee_le: string
          lot: number
          medecins: number
          mssante: number
          sites: number
          version: string
        }
        Insert: {
          cle?: string
          importee_le?: string
          lot: number
          medecins: number
          mssante: number
          sites: number
          version: string
        }
        Update: {
          cle?: string
          importee_le?: string
          lot?: number
          medecins?: number
          mssante?: number
          sites?: number
          version?: string
        }
        Relationships: []
      }
      app_settings: {
        Row: {
          description: string | null
          key: string
          updated_at: string
          value: Json
        }
        Insert: {
          description?: string | null
          key: string
          updated_at?: string
          value: Json
        }
        Update: {
          description?: string | null
          key?: string
          updated_at?: string
          value?: Json
        }
        Relationships: []
      }
      assistant_echanges: {
        Row: {
          conversation: string
          created_at: string
          id: string
          question: string
          recherches: Json
          reponse: string
          user_id: string
        }
        Insert: {
          conversation: string
          created_at?: string
          id?: string
          question: string
          recherches?: Json
          reponse: string
          user_id: string
        }
        Update: {
          conversation?: string
          created_at?: string
          id?: string
          question?: string
          recherches?: Json
          reponse?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "assistant_echanges_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      assistant_questions: {
        Row: {
          cout_dollars: number | null
          created_at: string
          id: string
          recherches_web: number
          statut: string
          user_id: string
        }
        Insert: {
          cout_dollars?: number | null
          created_at?: string
          id?: string
          recherches_web?: number
          statut?: string
          user_id: string
        }
        Update: {
          cout_dollars?: number | null
          created_at?: string
          id?: string
          recherches_web?: number
          statut?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "assistant_questions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      articles: {
        Row: {
          contenu: string | null
          created_at: string | null
          date_publication: string | null
          extrait: string | null
          id: string
          id_categorie: string | null
          image_couverture: string | null
          meta_description: string | null
          scheduled_at: string | null
          slug: string
          statut: string
          titre: string
          updated_at: string | null
        }
        Insert: {
          contenu?: string | null
          created_at?: string | null
          date_publication?: string | null
          extrait?: string | null
          id?: string
          id_categorie?: string | null
          image_couverture?: string | null
          meta_description?: string | null
          scheduled_at?: string | null
          slug: string
          statut?: string
          titre: string
          updated_at?: string | null
        }
        Update: {
          contenu?: string | null
          created_at?: string | null
          date_publication?: string | null
          extrait?: string | null
          id?: string
          id_categorie?: string | null
          image_couverture?: string | null
          meta_description?: string | null
          scheduled_at?: string | null
          slug?: string
          statut?: string
          titre?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "articles_id_categorie_fkey"
            columns: ["id_categorie"]
            isOneToOne: false
            referencedRelation: "articles_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      articles_categories: {
        Row: {
          created_at: string | null
          id: string
          nom: string
          position: number | null
          slug: string
          visible: boolean
        }
        Insert: {
          created_at?: string | null
          id?: string
          nom: string
          position?: number | null
          slug: string
          visible?: boolean
        }
        Update: {
          created_at?: string | null
          id?: string
          nom?: string
          position?: number | null
          slug?: string
          visible?: boolean
        }
        Relationships: []
      }
      articles_history: {
        Row: {
          article_id: string
          contenu: string | null
          extrait: string | null
          id: string
          id_categorie: string | null
          image_couverture: string | null
          meta_description: string | null
          saved_at: string
          saved_by: string | null
          slug: string
          statut: string | null
          titre: string | null
        }
        Insert: {
          article_id: string
          contenu?: string | null
          extrait?: string | null
          id?: string
          id_categorie?: string | null
          image_couverture?: string | null
          meta_description?: string | null
          saved_at?: string
          saved_by?: string | null
          slug: string
          statut?: string | null
          titre?: string | null
        }
        Update: {
          article_id?: string
          contenu?: string | null
          extrait?: string | null
          id?: string
          id_categorie?: string | null
          image_couverture?: string | null
          meta_description?: string | null
          saved_at?: string
          saved_by?: string | null
          slug?: string
          statut?: string | null
          titre?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "articles_history_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
        ]
      }
      avatar_generations: {
        Row: {
          created_at: string
          id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "avatar_generations_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      avatars: {
        Row: {
          display_order: number | null
          id: string
          url: string
          user_id: string | null
        }
        Insert: {
          display_order?: number | null
          id?: string
          url: string
          user_id?: string | null
        }
        Update: {
          display_order?: number | null
          id?: string
          url?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "avatars_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      backup_pings: {
        Row: {
          created_at: string
          effectue_le: string
          fichier: string
          id: string
          machine: string | null
          taille_octets: number
        }
        Insert: {
          created_at?: string
          effectue_le: string
          fichier: string
          id?: string
          machine?: string | null
          taille_octets: number
        }
        Update: {
          created_at?: string
          effectue_le?: string
          fichier?: string
          id?: string
          machine?: string | null
          taille_octets?: number
        }
        Relationships: []
      }
      categories: {
        Row: {
          actif: boolean | null
          categorie_defaut: boolean | null
          groupe_id: string | null
          has_note_redac: boolean
          icon: string | null
          id: string
          image_url: string | null
          intro: string | null
          label_filtres: string | null
          label_fonctionnalites: string | null
          meta_description: string | null
          nom: string
          position: number | null
          slug: string | null
        }
        Insert: {
          actif?: boolean | null
          categorie_defaut?: boolean | null
          groupe_id?: string | null
          has_note_redac?: boolean
          icon?: string | null
          id: string
          image_url?: string | null
          intro?: string | null
          label_filtres?: string | null
          label_fonctionnalites?: string | null
          meta_description?: string | null
          nom: string
          position?: number | null
          slug?: string | null
        }
        Update: {
          actif?: boolean | null
          categorie_defaut?: boolean | null
          groupe_id?: string | null
          has_note_redac?: boolean
          icon?: string | null
          id?: string
          image_url?: string | null
          intro?: string | null
          label_filtres?: string | null
          label_fonctionnalites?: string | null
          meta_description?: string | null
          nom?: string
          position?: number | null
          slug?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "categories_groupe_id_fkey"
            columns: ["groupe_id"]
            isOneToOne: false
            referencedRelation: "groupes_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      citations: {
        Row: {
          auteur: string | null
          created_at: string
          id: string
          propose_par: string | null
          statut: string
          text: string
          updated_at: string
        }
        Insert: {
          auteur?: string | null
          created_at?: string
          id?: string
          propose_par?: string | null
          statut?: string
          text: string
          updated_at?: string
        }
        Update: {
          auteur?: string | null
          created_at?: string
          id?: string
          propose_par?: string | null
          statut?: string
          text?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "citations_propose_par_fkey"
            columns: ["propose_par"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      compte_suppressions: {
        Row: {
          avec_suppression_avis: boolean
          deleted_at: string
          id: string
          nom: string | null
          prenom: string | null
          raison: string | null
          specialite: string | null
        }
        Insert: {
          avec_suppression_avis?: boolean
          deleted_at?: string
          id?: string
          nom?: string | null
          prenom?: string | null
          raison?: string | null
          specialite?: string | null
        }
        Update: {
          avec_suppression_avis?: boolean
          deleted_at?: string
          id?: string
          nom?: string | null
          prenom?: string | null
          raison?: string | null
          specialite?: string | null
        }
        Relationships: []
      }
      criteres: {
        Row: {
          id: string
          id_categorie: string | null
          identifiant_tech: string | null
          information: string | null
          is_enfant: boolean | null
          is_parent: boolean | null
          nom_capital: string | null
          nom_court: string | null
          nom_long: string | null
          parent_id: string | null
          question: string | null
          reponse_max: number | null
          reponse_min: number | null
          reponse_type: string | null
          type: string | null
        }
        Insert: {
          id: string
          id_categorie?: string | null
          identifiant_tech?: string | null
          information?: string | null
          is_enfant?: boolean | null
          is_parent?: boolean | null
          nom_capital?: string | null
          nom_court?: string | null
          nom_long?: string | null
          parent_id?: string | null
          question?: string | null
          reponse_max?: number | null
          reponse_min?: number | null
          reponse_type?: string | null
          type?: string | null
        }
        Update: {
          id?: string
          id_categorie?: string | null
          identifiant_tech?: string | null
          information?: string | null
          is_enfant?: boolean | null
          is_parent?: boolean | null
          nom_capital?: string | null
          nom_court?: string | null
          nom_long?: string | null
          parent_id?: string | null
          question?: string | null
          reponse_max?: number | null
          reponse_min?: number | null
          reponse_type?: string | null
          type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "criteres_id_categorie_fkey"
            columns: ["id_categorie"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "criteres_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "criteres"
            referencedColumns: ["id"]
          },
        ]
      }
      editeur_claims: {
        Row: {
          created_at: string | null
          editeur_id: string | null
          id: string
          libre_texte: string | null
          note_admin: string | null
          solution_id: string | null
          statut: string
          user_id: string
        }
        Insert: {
          created_at?: string | null
          editeur_id?: string | null
          id?: string
          libre_texte?: string | null
          note_admin?: string | null
          solution_id?: string | null
          statut?: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          editeur_id?: string | null
          id?: string
          libre_texte?: string | null
          note_admin?: string | null
          solution_id?: string | null
          statut?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "editeur_claims_editeur_id_fkey"
            columns: ["editeur_id"]
            isOneToOne: false
            referencedRelation: "editeurs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "editeur_claims_solution_id_fkey"
            columns: ["solution_id"]
            isOneToOne: false
            referencedRelation: "solutions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "editeur_claims_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      editeur_demandes_referencement: {
        Row: {
          created_at: string
          email_contact: string
          id: string
          message: string | null
          nom_editeur: string
          nom_solution: string | null
          site_web: string | null
        }
        Insert: {
          created_at?: string
          email_contact: string
          id?: string
          message?: string | null
          nom_editeur: string
          nom_solution?: string | null
          site_web?: string | null
        }
        Update: {
          created_at?: string
          email_contact?: string
          id?: string
          message?: string | null
          nom_editeur?: string
          nom_solution?: string | null
          site_web?: string | null
        }
        Relationships: []
      }
      editeurs: {
        Row: {
          affiche_sur_index: boolean
          contact_adresse: string | null
          contact_cp: string | null
          contact_pays: string | null
          contact_ville: string | null
          created_at: string | null
          description: string | null
          id: string
          logo_titre: string | null
          logo_url: string | null
          mot_editeur: string | null
          nb_employes: number | null
          nom: string | null
          nom_commercial: string | null
          parent_id: string | null
          siret: string | null
          slug: string
          updated_at: string | null
          website: string | null
        }
        Insert: {
          affiche_sur_index?: boolean
          contact_adresse?: string | null
          contact_cp?: string | null
          contact_pays?: string | null
          contact_ville?: string | null
          created_at?: string | null
          description?: string | null
          id: string
          logo_titre?: string | null
          logo_url?: string | null
          mot_editeur?: string | null
          nb_employes?: number | null
          nom?: string | null
          nom_commercial?: string | null
          parent_id?: string | null
          siret?: string | null
          slug: string
          updated_at?: string | null
          website?: string | null
        }
        Update: {
          affiche_sur_index?: boolean
          contact_adresse?: string | null
          contact_cp?: string | null
          contact_pays?: string | null
          contact_ville?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          logo_titre?: string | null
          logo_url?: string | null
          mot_editeur?: string | null
          nb_employes?: number | null
          nom?: string | null
          nom_commercial?: string | null
          parent_id?: string | null
          siret?: string | null
          slug?: string
          updated_at?: string | null
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "editeurs_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "editeurs"
            referencedColumns: ["id"]
          },
        ]
      }
      editeurs_edit_log: {
        Row: {
          ancienne_valeur: string | null
          champ: string
          created_at: string
          id: string
          id_cible: string
          nouvelle_valeur: string | null
          table_cible: string
          user_id: string | null
        }
        Insert: {
          ancienne_valeur?: string | null
          champ: string
          created_at?: string
          id?: string
          id_cible: string
          nouvelle_valeur?: string | null
          table_cible: string
          user_id?: string | null
        }
        Update: {
          ancienne_valeur?: string | null
          champ?: string
          created_at?: string
          id?: string
          id_cible?: string
          nouvelle_valeur?: string | null
          table_cible?: string
          user_id?: string | null
        }
        Relationships: []
      }
      email_templates: {
        Row: {
          contenu_html: string
          id: string
          label: string | null
          sujet: string
          updated_at: string | null
        }
        Insert: {
          contenu_html: string
          id: string
          label?: string | null
          sujet: string
          updated_at?: string | null
        }
        Update: {
          contenu_html?: string
          id?: string
          label?: string | null
          sujet?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      emails_campagnes: {
        Row: {
          created_at: string
          envoye_a: number | null
          id: string
          lien: string | null
          ref_id: string
          scheduled_at: string | null
          sent_at: string | null
          specialites_cibles: string[]
          statut: string
          texte_promoteur: string | null
          titre: string
          total: number | null
          type: string
        }
        Insert: {
          created_at?: string
          envoye_a?: number | null
          id?: string
          lien?: string | null
          ref_id: string
          scheduled_at?: string | null
          sent_at?: string | null
          specialites_cibles?: string[]
          statut?: string
          texte_promoteur?: string | null
          titre: string
          total?: number | null
          type: string
        }
        Update: {
          created_at?: string
          envoye_a?: number | null
          id?: string
          lien?: string | null
          ref_id?: string
          scheduled_at?: string | null
          sent_at?: string | null
          specialites_cibles?: string[]
          statut?: string
          texte_promoteur?: string | null
          titre?: string
          total?: number | null
          type?: string
        }
        Relationships: []
      }
      etudes_cliniques: {
        Row: {
          created_at: string | null
          created_by: string | null
          date_debut: string | null
          date_fin: string | null
          description: string | null
          id: string
          images: Json | null
          lien: string | null
          specialites_cibles: string[] | null
          statut: string
          titre: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          date_debut?: string | null
          date_fin?: string | null
          description?: string | null
          id?: string
          images?: Json | null
          lien?: string | null
          specialites_cibles?: string[] | null
          statut?: string
          titre: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          date_debut?: string | null
          date_fin?: string | null
          description?: string | null
          id?: string
          images?: Json | null
          lien?: string | null
          specialites_cibles?: string[] | null
          statut?: string
          titre?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "etudes_cliniques_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      evaluations: {
        Row: {
          created_at: string | null
          email_temp: string | null
          id: string
          last_date_note: string | null
          last_relance_psc_sent_at: string | null
          last_relance_sent_at: string | null
          moyenne_utilisateur: number | null
          relance_count: number
          relance_incomplet_sent_at: string | null
          relance_psc_count: number | null
          scores: Json
          solution_id: string | null
          statut: string | null
          temps_precedente_solution: string | null
          token_verification: string | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          email_temp?: string | null
          id?: string
          last_date_note?: string | null
          last_relance_psc_sent_at?: string | null
          last_relance_sent_at?: string | null
          moyenne_utilisateur?: number | null
          relance_count?: number
          relance_incomplet_sent_at?: string | null
          relance_psc_count?: number | null
          scores?: Json
          solution_id?: string | null
          statut?: string | null
          temps_precedente_solution?: string | null
          token_verification?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          email_temp?: string | null
          id?: string
          last_date_note?: string | null
          last_relance_psc_sent_at?: string | null
          last_relance_sent_at?: string | null
          moyenne_utilisateur?: number | null
          relance_count?: number
          relance_incomplet_sent_at?: string | null
          relance_psc_count?: number | null
          scores?: Json
          solution_id?: string | null
          statut?: string | null
          temps_precedente_solution?: string | null
          token_verification?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "evaluations_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_evaluations_solution"
            columns: ["solution_id"]
            isOneToOne: false
            referencedRelation: "solutions"
            referencedColumns: ["id"]
          },
        ]
      }
      evaluations_notes_figees: {
        Row: {
          created_at: string
          evaluation_id: string
          moyenne: number | null
          scores: Json
          source: string
        }
        Insert: {
          created_at?: string
          evaluation_id: string
          moyenne?: number | null
          scores?: Json
          source: string
        }
        Update: {
          created_at?: string
          evaluation_id?: string
          moyenne?: number | null
          scores?: Json
          source?: string
        }
        Relationships: [
          {
            foreignKeyName: "evaluations_notes_figees_evaluation_id_fkey"
            columns: ["evaluation_id"]
            isOneToOne: true
            referencedRelation: "evaluations"
            referencedColumns: ["id"]
          },
        ]
      }
      fiches_annuaire: {
        Row: {
          code_postal: string | null
          commune_insee: string | null
          created_at: string
          inactivite_avis_effacement_le: string | null
          inactivite_avis_masquage_le: string | null
          inactivite_masquee_le: string | null
          lat: number | null
          lon: number | null
          mise_a_jour: string
          moyen_contact: string | null
          mssante: string | null
          nouveaux_patients: boolean | null
          nouveaux_patients_le: string | null
          publiee: boolean
          publiee_accord_le: string | null
          publiee_accord_version: string | null
          rpps: string
          telephone_cabinet: string | null
          ville: string | null
        }
        Insert: {
          code_postal?: string | null
          commune_insee?: string | null
          created_at?: string
          inactivite_avis_effacement_le?: string | null
          inactivite_avis_masquage_le?: string | null
          inactivite_masquee_le?: string | null
          lat?: number | null
          lon?: number | null
          mise_a_jour?: string
          moyen_contact?: string | null
          mssante?: string | null
          nouveaux_patients?: boolean | null
          nouveaux_patients_le?: string | null
          publiee?: boolean
          publiee_accord_le?: string | null
          publiee_accord_version?: string | null
          rpps: string
          telephone_cabinet?: string | null
          ville?: string | null
        }
        Update: {
          code_postal?: string | null
          commune_insee?: string | null
          created_at?: string
          inactivite_avis_effacement_le?: string | null
          inactivite_avis_masquage_le?: string | null
          inactivite_masquee_le?: string | null
          lat?: number | null
          lon?: number | null
          mise_a_jour?: string
          moyen_contact?: string | null
          mssante?: string | null
          nouveaux_patients?: boolean | null
          nouveaux_patients_le?: string | null
          publiee?: boolean
          publiee_accord_le?: string | null
          publiee_accord_version?: string | null
          rpps?: string
          telephone_cabinet?: string | null
          ville?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fiches_annuaire_rpps_fkey"
            columns: ["rpps"]
            isOneToOne: true
            referencedRelation: "identites_psc"
            referencedColumns: ["rpps"]
          },
        ]
      }
      fiches_annuaire_portables: {
        Row: {
          mise_a_jour: string
          portable: string
          rpps: string
          visible: boolean
          visible_accord_le: string | null
          visible_accord_version: string | null
        }
        Insert: {
          mise_a_jour?: string
          portable: string
          rpps: string
          visible?: boolean
          visible_accord_le?: string | null
          visible_accord_version?: string | null
        }
        Update: {
          mise_a_jour?: string
          portable?: string
          rpps?: string
          visible?: boolean
          visible_accord_le?: string | null
          visible_accord_version?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fiches_annuaire_portables_rpps_fkey"
            columns: ["rpps"]
            isOneToOne: true
            referencedRelation: "fiches_annuaire"
            referencedColumns: ["rpps"]
          },
        ]
      }
      fiches_intitules: {
        Row: {
          created_at: string
          intitule_id: string
          rpps: string
        }
        Insert: {
          created_at?: string
          intitule_id: string
          rpps: string
        }
        Update: {
          created_at?: string
          intitule_id?: string
          rpps?: string
        }
        Relationships: [
          {
            foreignKeyName: "fiches_intitules_intitule_id_fkey"
            columns: ["intitule_id"]
            isOneToOne: false
            referencedRelation: "intitules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fiches_intitules_rpps_fkey"
            columns: ["rpps"]
            isOneToOne: false
            referencedRelation: "fiches_annuaire"
            referencedColumns: ["rpps"]
          },
        ]
      }
      groupes_categories: {
        Row: {
          id: string
          nom: string
          ordre: number
        }
        Insert: {
          id?: string
          nom: string
          ordre?: number
        }
        Update: {
          id?: string
          nom?: string
          ordre?: number
        }
        Relationships: []
      }
      identites_psc: {
        Row: {
          code_profession: string | null
          derniere_connexion_psc: string
          nom: string | null
          prenom: string | null
          rpps: string
          specialite_code: string | null
          user_id: string | null
          verifie_le: string
        }
        Insert: {
          code_profession?: string | null
          derniere_connexion_psc?: string
          nom?: string | null
          prenom?: string | null
          rpps: string
          specialite_code?: string | null
          user_id?: string | null
          verifie_le?: string
        }
        Update: {
          code_profession?: string | null
          derniere_connexion_psc?: string
          nom?: string | null
          prenom?: string | null
          rpps?: string
          specialite_code?: string | null
          user_id?: string | null
          verifie_le?: string
        }
        Relationships: [
          {
            foreignKeyName: "identites_psc_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      intitules: {
        Row: {
          created_at: string
          decide_le: string | null
          groupe: string | null
          id: string
          libelle: string
          professions: string[]
          propose_par_rpps: string | null
          specialites_sm: string[]
          statut: string
          synonymes: string[]
          type: string
        }
        Insert: {
          created_at?: string
          decide_le?: string | null
          groupe?: string | null
          id?: string
          libelle: string
          professions?: string[]
          propose_par_rpps?: string | null
          specialites_sm?: string[]
          statut?: string
          synonymes?: string[]
          type?: string
        }
        Update: {
          created_at?: string
          decide_le?: string | null
          groupe?: string | null
          id?: string
          libelle?: string
          professions?: string[]
          propose_par_rpps?: string | null
          specialites_sm?: string[]
          statut?: string
          synonymes?: string[]
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "intitules_propose_par_rpps_fkey"
            columns: ["propose_par_rpps"]
            isOneToOne: false
            referencedRelation: "identites_psc"
            referencedColumns: ["rpps"]
          },
        ]
      }
      newsletters: {
        Row: {
          contenu_html: string | null
          contenu_json: Json | null
          created_at: string | null
          id: string
          mois: string
          notified_at: string | null
          recipient_count: number | null
          reminded_at: string | null
          scheduled_at: string | null
          sent_at: string | null
          status: string
          sujet: string | null
        }
        Insert: {
          contenu_html?: string | null
          contenu_json?: Json | null
          created_at?: string | null
          id?: string
          mois: string
          notified_at?: string | null
          recipient_count?: number | null
          reminded_at?: string | null
          scheduled_at?: string | null
          sent_at?: string | null
          status?: string
          sujet?: string | null
        }
        Update: {
          contenu_html?: string | null
          contenu_json?: Json | null
          created_at?: string | null
          id?: string
          mois?: string
          notified_at?: string | null
          recipient_count?: number | null
          reminded_at?: string | null
          scheduled_at?: string | null
          sent_at?: string | null
          status?: string
          sujet?: string | null
        }
        Relationships: []
      }
      pages_statiques: {
        Row: {
          contenu: string | null
          created_at: string | null
          id: string
          image_couverture: string | null
          meta_description: string | null
          metadata: Json | null
          slug: string
          titre: string
          updated_at: string | null
        }
        Insert: {
          contenu?: string | null
          created_at?: string | null
          id?: string
          image_couverture?: string | null
          meta_description?: string | null
          metadata?: Json | null
          slug: string
          titre: string
          updated_at?: string | null
        }
        Update: {
          contenu?: string | null
          created_at?: string | null
          id?: string
          image_couverture?: string | null
          meta_description?: string | null
          metadata?: Json | null
          slug?: string
          titre?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      pages_statiques_history: {
        Row: {
          contenu: string | null
          id: string
          image_couverture: string | null
          meta_description: string | null
          metadata: Json | null
          page_id: string
          saved_at: string
          saved_by: string | null
          slug: string
          titre: string | null
        }
        Insert: {
          contenu?: string | null
          id?: string
          image_couverture?: string | null
          meta_description?: string | null
          metadata?: Json | null
          page_id: string
          saved_at?: string
          saved_by?: string | null
          slug: string
          titre?: string | null
        }
        Update: {
          contenu?: string | null
          id?: string
          image_couverture?: string | null
          meta_description?: string | null
          metadata?: Json | null
          page_id?: string
          saved_at?: string
          saved_by?: string | null
          slug?: string
          titre?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pages_statiques_history_page_id_fkey"
            columns: ["page_id"]
            isOneToOne: false
            referencedRelation: "pages_statiques"
            referencedColumns: ["id"]
          },
        ]
      }
      partenaires: {
        Row: {
          actif: boolean | null
          created_at: string | null
          id: string
          lien_url: string | null
          logo_url: string | null
          nom: string
          position: number | null
        }
        Insert: {
          actif?: boolean | null
          created_at?: string | null
          id?: string
          lien_url?: string | null
          logo_url?: string | null
          nom: string
          position?: number | null
        }
        Update: {
          actif?: boolean | null
          created_at?: string | null
          id?: string
          lien_url?: string | null
          logo_url?: string | null
          nom?: string
          position?: number | null
        }
        Relationships: []
      }
      posts_reseaux: {
        Row: {
          article_id: string | null
          created_at: string
          cree_par: string | null
          envoye_le: string | null
          erreur: string | null
          id: string
          image_url: string | null
          media: string
          programme_le: string | null
          reseau: string
          statut: string
          texte: string
          updated_at: string
          video_id: string | null
        }
        Insert: {
          article_id?: string | null
          created_at?: string
          cree_par?: string | null
          envoye_le?: string | null
          erreur?: string | null
          id?: string
          image_url?: string | null
          media?: string
          programme_le?: string | null
          reseau: string
          statut?: string
          texte?: string
          updated_at?: string
          video_id?: string | null
        }
        Update: {
          article_id?: string | null
          created_at?: string
          cree_par?: string | null
          envoye_le?: string | null
          erreur?: string | null
          id?: string
          image_url?: string | null
          media?: string
          programme_le?: string | null
          reseau?: string
          statut?: string
          texte?: string
          updated_at?: string
          video_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "posts_reseaux_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posts_reseaux_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "videos"
            referencedColumns: ["id"]
          },
        ]
      }
      preferences: {
        Row: {
          id: string
          libelle: string | null
        }
        Insert: {
          id: string
          libelle?: string | null
        }
        Update: {
          id?: string
          libelle?: string | null
        }
        Relationships: []
      }
      previsionnels_msp: {
        Row: {
          created_at: string
          donnees: Json
          id: string
          nom: string
          partage_jeton: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          donnees: Json
          id?: string
          nom: string
          partage_jeton?: string | null
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          donnees?: Json
          id?: string
          nom?: string
          partage_jeton?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "previsionnels_msp_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      propositions_articles: {
        Row: {
          angle: string
          article_id: string | null
          cadrage: string | null
          created_at: string
          id: string
          longueur: string
          lot_id: string
          semaine: string
          sources: Json
          statut: string
          titre: string
          type: string
          updated_at: string
        }
        Insert: {
          angle: string
          article_id?: string | null
          cadrage?: string | null
          created_at?: string
          id?: string
          longueur?: string
          lot_id: string
          semaine: string
          sources?: Json
          statut?: string
          titre: string
          type?: string
          updated_at?: string
        }
        Update: {
          angle?: string
          article_id?: string | null
          cadrage?: string | null
          created_at?: string
          id?: string
          longueur?: string
          lot_id?: string
          semaine?: string
          sources?: Json
          statut?: string
          titre?: string
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "propositions_articles_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
        ]
      }
      propositions_utilisateurs: {
        Row: {
          admin_notes: string | null
          created_at: string
          description: string
          id: string
          statut: string
          titre: string
          type: string
          updated_at: string
          url_concernee: string | null
          user_id: string | null
        }
        Insert: {
          admin_notes?: string | null
          created_at?: string
          description: string
          id?: string
          statut?: string
          titre: string
          type: string
          updated_at?: string
          url_concernee?: string | null
          user_id?: string | null
        }
        Update: {
          admin_notes?: string | null
          created_at?: string
          description?: string
          id?: string
          statut?: string
          titre?: string
          type?: string
          updated_at?: string
          url_concernee?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      psc_session_events: {
        Row: {
          correlation_id: string
          created_at: string
          detail: string | null
          id: string
          step: string
          user_id: string | null
        }
        Insert: {
          correlation_id: string
          created_at?: string
          detail?: string | null
          id?: string
          step: string
          user_id?: string | null
        }
        Update: {
          correlation_id?: string
          created_at?: string
          detail?: string | null
          id?: string
          step?: string
          user_id?: string | null
        }
        Relationships: []
      }
      questionnaire_questions: {
        Row: {
          critere_majeur: string
          id: string
          key: string
          nom_court: string | null
          ordre: number
          question: string
          section_id: string
        }
        Insert: {
          critere_majeur: string
          id?: string
          key: string
          nom_court?: string | null
          ordre?: number
          question: string
          section_id: string
        }
        Update: {
          critere_majeur?: string
          id?: string
          key?: string
          nom_court?: string | null
          ordre?: number
          question?: string
          section_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "questionnaire_questions_section_id_fkey"
            columns: ["section_id"]
            isOneToOne: false
            referencedRelation: "questionnaire_sections"
            referencedColumns: ["id"]
          },
        ]
      }
      questionnaire_sections: {
        Row: {
          categorie_slug: string
          id: string
          introduction: string | null
          ordre: number
          titre: string
        }
        Insert: {
          categorie_slug: string
          id?: string
          introduction?: string | null
          ordre?: number
          titre: string
        }
        Update: {
          categorie_slug?: string
          id?: string
          introduction?: string | null
          ordre?: number
          titre?: string
        }
        Relationships: []
      }
      questionnaires_these: {
        Row: {
          created_at: string | null
          created_by: string | null
          date_fin: string | null
          description: string | null
          id: string
          image_url: string | null
          lien: string
          specialites_cibles: string[] | null
          statut: string
          titre: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          date_fin?: string | null
          description?: string | null
          id?: string
          image_url?: string | null
          lien: string
          specialites_cibles?: string[] | null
          statut?: string
          titre: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          date_fin?: string | null
          description?: string | null
          id?: string
          image_url?: string | null
          lien?: string
          specialites_cibles?: string[] | null
          statut?: string
          titre?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "questionnaires_these_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      resultats: {
        Row: {
          avis_redac: string | null
          critere_id: string | null
          firebase_moyenne_base5: number | null
          firebase_nb_notes: number | null
          id: string
          moyenne_utilisateurs: number | null
          moyenne_utilisateurs_base5: number | null
          nb_notes: number | null
          note_redac: number | null
          note_redac_base5: number | null
          notes: Json | null
          nps: number | null
          repartition: Json | null
          solution_id: string | null
        }
        Insert: {
          avis_redac?: string | null
          critere_id?: string | null
          firebase_moyenne_base5?: number | null
          firebase_nb_notes?: number | null
          id?: string
          moyenne_utilisateurs?: number | null
          moyenne_utilisateurs_base5?: number | null
          nb_notes?: number | null
          note_redac?: number | null
          note_redac_base5?: number | null
          notes?: Json | null
          nps?: number | null
          repartition?: Json | null
          solution_id?: string | null
        }
        Update: {
          avis_redac?: string | null
          critere_id?: string | null
          firebase_moyenne_base5?: number | null
          firebase_nb_notes?: number | null
          id?: string
          moyenne_utilisateurs?: number | null
          moyenne_utilisateurs_base5?: number | null
          nb_notes?: number | null
          note_redac?: number | null
          note_redac_base5?: number | null
          notes?: Json | null
          nps?: number | null
          repartition?: Json | null
          solution_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_resultats_solution"
            columns: ["solution_id"]
            isOneToOne: false
            referencedRelation: "solutions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "resultats_critere_id_fkey"
            columns: ["critere_id"]
            isOneToOne: false
            referencedRelation: "criteres"
            referencedColumns: ["id"]
          },
        ]
      }
      site_config: {
        Row: {
          cle: string
          valeur: string
        }
        Insert: {
          cle: string
          valeur: string
        }
        Update: {
          cle?: string
          valeur?: string
        }
        Relationships: []
      }
      solution_communautes: {
        Row: {
          approved_at: string | null
          created_at: string
          description: string | null
          id: string
          nom: string
          note_admin: string | null
          proposed_by: string | null
          proposer_email: string | null
          solution_id: string
          statut: string
          type: string
          url: string
        }
        Insert: {
          approved_at?: string | null
          created_at?: string
          description?: string | null
          id?: string
          nom: string
          note_admin?: string | null
          proposed_by?: string | null
          proposer_email?: string | null
          solution_id: string
          statut?: string
          type: string
          url: string
        }
        Update: {
          approved_at?: string | null
          created_at?: string
          description?: string | null
          id?: string
          nom?: string
          note_admin?: string | null
          proposed_by?: string | null
          proposer_email?: string | null
          solution_id?: string
          statut?: string
          type?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "solution_communautes_solution_id_fkey"
            columns: ["solution_id"]
            isOneToOne: false
            referencedRelation: "solutions"
            referencedColumns: ["id"]
          },
        ]
      }
      solution_liens: {
        Row: {
          created_at: string
          description: string | null
          id: string
          solution_a_id: string
          solution_b_id: string
          type: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          solution_a_id: string
          solution_b_id: string
          type?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          solution_a_id?: string
          solution_b_id?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "solution_liens_solution_a_id_fkey"
            columns: ["solution_a_id"]
            isOneToOne: false
            referencedRelation: "solutions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solution_liens_solution_b_id_fkey"
            columns: ["solution_b_id"]
            isOneToOne: false
            referencedRelation: "solutions"
            referencedColumns: ["id"]
          },
        ]
      }
      solutions: {
        Row: {
          actif: boolean | null
          contacts_commerciaux: Json
          contacts_support: Json
          created_at: string | null
          date_maj: string | null
          description: string | null
          evaluation_redac_avis: string | null
          evaluation_redac_note: number | null
          evaluation_redac_points_faibles: string[] | null
          evaluation_redac_points_forts: string[] | null
          id: string
          id_categorie: string | null
          id_editeur: string | null
          is_firebase_legacy: boolean
          logo_titre: string | null
          logo_url: string | null
          meta: Json | null
          mot_editeur: string | null
          nb_discussions: number | null
          nom: string
          nom_seo: string | null
          pays_origine: string | null
          prix_devise: string | null
          prix_duree_engagement_mois: number | null
          prix_frequence: string | null
          prix_ttc: number | null
          prix_ttc_max: number | null
          prix_ttc_min: number | null
          slug: string | null
          support_website: string | null
          updated_at: string | null
          website: string | null
        }
        Insert: {
          actif?: boolean | null
          contacts_commerciaux?: Json
          contacts_support?: Json
          created_at?: string | null
          date_maj?: string | null
          description?: string | null
          evaluation_redac_avis?: string | null
          evaluation_redac_note?: number | null
          evaluation_redac_points_faibles?: string[] | null
          evaluation_redac_points_forts?: string[] | null
          id?: string
          id_categorie?: string | null
          id_editeur?: string | null
          is_firebase_legacy?: boolean
          logo_titre?: string | null
          logo_url?: string | null
          meta?: Json | null
          mot_editeur?: string | null
          nb_discussions?: number | null
          nom: string
          nom_seo?: string | null
          pays_origine?: string | null
          prix_devise?: string | null
          prix_duree_engagement_mois?: number | null
          prix_frequence?: string | null
          prix_ttc?: number | null
          prix_ttc_max?: number | null
          prix_ttc_min?: number | null
          slug?: string | null
          support_website?: string | null
          updated_at?: string | null
          website?: string | null
        }
        Update: {
          actif?: boolean | null
          contacts_commerciaux?: Json
          contacts_support?: Json
          created_at?: string | null
          date_maj?: string | null
          description?: string | null
          evaluation_redac_avis?: string | null
          evaluation_redac_note?: number | null
          evaluation_redac_points_faibles?: string[] | null
          evaluation_redac_points_forts?: string[] | null
          id?: string
          id_categorie?: string | null
          id_editeur?: string | null
          is_firebase_legacy?: boolean
          logo_titre?: string | null
          logo_url?: string | null
          meta?: Json | null
          mot_editeur?: string | null
          nb_discussions?: number | null
          nom?: string
          nom_seo?: string | null
          pays_origine?: string | null
          prix_devise?: string | null
          prix_duree_engagement_mois?: number | null
          prix_frequence?: string | null
          prix_ttc?: number | null
          prix_ttc_max?: number | null
          prix_ttc_min?: number | null
          slug?: string | null
          support_website?: string | null
          updated_at?: string | null
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "solutions_id_categorie_fkey"
            columns: ["id_categorie"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solutions_id_editeur_fkey"
            columns: ["id_editeur"]
            isOneToOne: false
            referencedRelation: "editeurs"
            referencedColumns: ["id"]
          },
        ]
      }
      solutions_criteres_actifs: {
        Row: {
          id: number
          id_critere: string | null
          id_solution: string | null
        }
        Insert: {
          id?: number
          id_critere?: string | null
          id_solution?: string | null
        }
        Update: {
          id?: number
          id_critere?: string | null
          id_solution?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_criteres_actifs_critere"
            columns: ["id_critere"]
            isOneToOne: false
            referencedRelation: "criteres"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_criteres_actifs_solution"
            columns: ["id_solution"]
            isOneToOne: false
            referencedRelation: "solutions"
            referencedColumns: ["id"]
          },
        ]
      }
      solutions_favorites: {
        Row: {
          created_at: string | null
          solution_id: string
          user_id: string
        }
        Insert: {
          created_at?: string | null
          solution_id: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          solution_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_favorites_solution"
            columns: ["solution_id"]
            isOneToOne: false
            referencedRelation: "solutions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solutions_favorites_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      solutions_galerie: {
        Row: {
          description: string | null
          id: number
          id_solution: string | null
          is_videos_principales: boolean | null
          ordre: number | null
          titre: string | null
          type: string | null
          url: string | null
          vignette: string | null
        }
        Insert: {
          description?: string | null
          id?: number
          id_solution?: string | null
          is_videos_principales?: boolean | null
          ordre?: number | null
          titre?: string | null
          type?: string | null
          url?: string | null
          vignette?: string | null
        }
        Update: {
          description?: string | null
          id?: number
          id_solution?: string | null
          is_videos_principales?: boolean | null
          ordre?: number | null
          titre?: string | null
          type?: string | null
          url?: string | null
          vignette?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_galerie_solution"
            columns: ["id_solution"]
            isOneToOne: false
            referencedRelation: "solutions"
            referencedColumns: ["id"]
          },
        ]
      }
      solutions_tags: {
        Row: {
          id: number
          id_solution: string | null
          id_tag: string | null
          is_tag_principal: boolean | null
          ordre: number | null
        }
        Insert: {
          id?: number
          id_solution?: string | null
          id_tag?: string | null
          is_tag_principal?: boolean | null
          ordre?: number | null
        }
        Update: {
          id?: number
          id_solution?: string | null
          id_tag?: string | null
          is_tag_principal?: boolean | null
          ordre?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_solutions_tags_tag"
            columns: ["id_tag"]
            isOneToOne: false
            referencedRelation: "tags"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_tags_solution"
            columns: ["id_solution"]
            isOneToOne: false
            referencedRelation: "solutions"
            referencedColumns: ["id"]
          },
        ]
      }
      solutions_utilisees: {
        Row: {
          date_debut: string | null
          date_fin: string | null
          id: string
          solution_id: string | null
          solution_precedente_id: string | null
          statut_evaluation: string | null
          user_id: string | null
        }
        Insert: {
          date_debut?: string | null
          date_fin?: string | null
          id?: string
          solution_id?: string | null
          solution_precedente_id?: string | null
          statut_evaluation?: string | null
          user_id?: string | null
        }
        Update: {
          date_debut?: string | null
          date_fin?: string | null
          id?: string
          solution_id?: string | null
          solution_precedente_id?: string | null
          statut_evaluation?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_utilisees_solution"
            columns: ["solution_id"]
            isOneToOne: false
            referencedRelation: "solutions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_utilisees_solution_precedente"
            columns: ["solution_precedente_id"]
            isOneToOne: false
            referencedRelation: "solutions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solutions_utilisees_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      suggestions_acronymes: {
        Row: {
          created_at: string | null
          definition: string
          description: string | null
          email: string | null
          id: string
          sigle: string
        }
        Insert: {
          created_at?: string | null
          definition: string
          description?: string | null
          email?: string | null
          id?: string
          sigle: string
        }
        Update: {
          created_at?: string | null
          definition?: string
          description?: string | null
          email?: string | null
          id?: string
          sigle?: string
        }
        Relationships: []
      }
      tags: {
        Row: {
          id: string
          id_categorie: string | null
          is_separator: boolean
          is_tag_principal: boolean | null
          libelle: string | null
          ordre: number | null
          parent_ids: string[]
        }
        Insert: {
          id: string
          id_categorie?: string | null
          is_separator?: boolean
          is_tag_principal?: boolean | null
          libelle?: string | null
          ordre?: number | null
          parent_ids?: string[]
        }
        Update: {
          id?: string
          id_categorie?: string | null
          is_separator?: boolean
          is_tag_principal?: boolean | null
          libelle?: string | null
          ordre?: number | null
          parent_ids?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "tags_id_categorie_fkey"
            columns: ["id_categorie"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      users: {
        Row: {
          annee_naissance: number | null
          contact_adresse: string | null
          contact_cp: string | null
          contact_email: string | null
          contact_pays: string | null
          contact_telephone: string | null
          contact_ville: string | null
          created_at: string | null
          densite_population: string | null
          editeur_id: string | null
          email: string | null
          email_non_verifie: boolean
          gestion_accueil: string | null
          id: string
          is_actif: boolean | null
          is_complete: boolean | null
          is_etudiant: boolean | null
          lieu_exercice: string | null
          mode_exercice: string | null
          mode_exercice_secondaire: string | null
          niveau_outils_numeriques: string | null
          nom: string | null
          portrait: string | null
          prenom: string | null
          pseudo: string | null
          role: string | null
          rpps: string | null
          specialite: string | null
          specialite_secondaire: string | null
          updated_at: string | null
        }
        Insert: {
          annee_naissance?: number | null
          contact_adresse?: string | null
          contact_cp?: string | null
          contact_email?: string | null
          contact_pays?: string | null
          contact_telephone?: string | null
          contact_ville?: string | null
          created_at?: string | null
          densite_population?: string | null
          editeur_id?: string | null
          email?: string | null
          email_non_verifie?: boolean
          gestion_accueil?: string | null
          id: string
          is_actif?: boolean | null
          is_complete?: boolean | null
          is_etudiant?: boolean | null
          lieu_exercice?: string | null
          mode_exercice?: string | null
          mode_exercice_secondaire?: string | null
          niveau_outils_numeriques?: string | null
          nom?: string | null
          portrait?: string | null
          prenom?: string | null
          pseudo?: string | null
          role?: string | null
          rpps?: string | null
          specialite?: string | null
          specialite_secondaire?: string | null
          updated_at?: string | null
        }
        Update: {
          annee_naissance?: number | null
          contact_adresse?: string | null
          contact_cp?: string | null
          contact_email?: string | null
          contact_pays?: string | null
          contact_telephone?: string | null
          contact_ville?: string | null
          created_at?: string | null
          densite_population?: string | null
          editeur_id?: string | null
          email?: string | null
          email_non_verifie?: boolean
          gestion_accueil?: string | null
          id?: string
          is_actif?: boolean | null
          is_complete?: boolean | null
          is_etudiant?: boolean | null
          lieu_exercice?: string | null
          mode_exercice?: string | null
          mode_exercice_secondaire?: string | null
          niveau_outils_numeriques?: string | null
          nom?: string | null
          portrait?: string | null
          prenom?: string | null
          pseudo?: string | null
          role?: string | null
          rpps?: string | null
          specialite?: string | null
          specialite_secondaire?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "users_editeur_id_fkey"
            columns: ["editeur_id"]
            isOneToOne: false
            referencedRelation: "editeurs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "users_portrait_fkey"
            columns: ["portrait"]
            isOneToOne: false
            referencedRelation: "avatars"
            referencedColumns: ["id"]
          },
        ]
      }
      users_notification_preferences: {
        Row: {
          etudes_cliniques: boolean
          marketing_emails: boolean
          questionnaires_these: boolean
          relance_emails: boolean
          updated_at: string | null
          user_id: string
        }
        Insert: {
          etudes_cliniques?: boolean
          marketing_emails?: boolean
          questionnaires_these?: boolean
          relance_emails?: boolean
          updated_at?: string | null
          user_id: string
        }
        Update: {
          etudes_cliniques?: boolean
          marketing_emails?: boolean
          questionnaires_these?: boolean
          relance_emails?: boolean
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      users_preferences: {
        Row: {
          preference_id: string
          user_id: string
        }
        Insert: {
          preference_id: string
          user_id: string
        }
        Update: {
          preference_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_users_preferences_preference"
            columns: ["preference_id"]
            isOneToOne: false
            referencedRelation: "preferences"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "users_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      video_rubriques: {
        Row: {
          id: string
          nom: string
          ordre: number
        }
        Insert: {
          id?: string
          nom: string
          ordre?: number
        }
        Update: {
          id?: string
          nom?: string
          ordre?: number
        }
        Relationships: []
      }
      video_solutions: {
        Row: {
          created_at: string
          ordre: number
          solution_id: string
          video_id: string
        }
        Insert: {
          created_at?: string
          ordre?: number
          solution_id: string
          video_id: string
        }
        Update: {
          created_at?: string
          ordre?: number
          solution_id?: string
          video_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "video_solutions_solution_id_fkey"
            columns: ["solution_id"]
            isOneToOne: false
            referencedRelation: "solutions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "video_solutions_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "videos"
            referencedColumns: ["id"]
          },
        ]
      }
      videos: {
        Row: {
          created_at: string | null
          created_by: string | null
          description: string | null
          homepage_ordre: number | null
          homepage_pinned_at: string | null
          id: string
          is_videos_principales: boolean | null
          ordre: number | null
          rubrique_id: string | null
          statut: string
          theme: string | null
          titre: string | null
          type: string | null
          url: string | null
          vignette: string | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          homepage_ordre?: number | null
          homepage_pinned_at?: string | null
          id?: string
          is_videos_principales?: boolean | null
          ordre?: number | null
          rubrique_id?: string | null
          statut?: string
          theme?: string | null
          titre?: string | null
          type?: string | null
          url?: string | null
          vignette?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          homepage_ordre?: number | null
          homepage_pinned_at?: string | null
          id?: string
          is_videos_principales?: boolean | null
          ordre?: number | null
          rubrique_id?: string | null
          statut?: string
          theme?: string | null
          titre?: string | null
          type?: string | null
          url?: string | null
          vignette?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "videos_rubrique_id_fkey"
            columns: ["rubrique_id"]
            isOneToOne: false
            referencedRelation: "video_rubriques"
            referencedColumns: ["id"]
          },
        ]
      }
      videos_fichiers: {
        Row: {
          chemin: string
          created_at: string
          depose_par: string | null
          format: string
          id: string
          nom_origine: string | null
          taille: number
          type_mime: string
          video_id: string
        }
        Insert: {
          chemin: string
          created_at?: string
          depose_par?: string | null
          format: string
          id?: string
          nom_origine?: string | null
          taille: number
          type_mime: string
          video_id: string
        }
        Update: {
          chemin?: string
          created_at?: string
          depose_par?: string | null
          format?: string
          id?: string
          nom_origine?: string | null
          taille?: number
          type_mime?: string
          video_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "videos_fichiers_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "videos"
            referencedColumns: ["id"]
          },
        ]
      }
      visuels_reseaux: {
        Row: {
          article_id: string | null
          chemin: string
          created_at: string
          format: string
          id: string
          reglages: Json
          updated_at: string
          url: string
          video_id: string | null
        }
        Insert: {
          article_id?: string | null
          chemin: string
          created_at?: string
          format: string
          id?: string
          reglages?: Json
          updated_at?: string
          url: string
          video_id?: string | null
        }
        Update: {
          article_id?: string | null
          chemin?: string
          created_at?: string
          format?: string
          id?: string
          reglages?: Json
          updated_at?: string
          url?: string
          video_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "visuels_reseaux_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visuels_reseaux_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "videos"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      annuaire_activer_lot: {
        Args: { p_lot: number; p_version: string }
        Returns: Json
      }
      annuaire_afficher_portable: { Args: { p_rpps: string }; Returns: string }
      annuaire_compter: {
        Args: {
          p_intitule?: string
          p_lat?: number
          p_lon?: number
          p_nouveaux_patients?: boolean
          p_rayon_km?: number
          p_specialites?: string[]
          p_specialites_equivalentes?: string[]
          p_texte?: string
        }
        Returns: number
      }
      annuaire_fiche: {
        Args: { p_rpps: string }
        Returns: {
          a_une_fiche: boolean
          code_postal: string
          code_profession: string
          competences: string[]
          lat: number
          lieux: Json
          lon: number
          mise_a_jour: string
          moyen_contact: string
          mssante: string
          mssante_ans: string[]
          nom: string
          nouveaux_patients: boolean
          nouveaux_patients_le: string
          portable_disponible: boolean
          prenom: string
          rpps: string
          source_version: string
          specialite: string
          specialite_code: string
          telephone_cabinet: string
          ville: string
        }[]
      }
      annuaire_filtres: {
        Args: {
          p_intitule: string
          p_nouveaux_patients: boolean
          p_specialites: string[]
          p_specialites_equivalentes: string[]
          p_texte: string
        }
        Returns: Record<string, unknown>
      }
      annuaire_lecteur_autorise: { Args: never; Returns: boolean }
      annuaire_normaliser: { Args: { t: string }; Returns: string }
      annuaire_portable_pour: {
        Args: { p_lecteur_rpps: string; p_rpps: string }
        Returns: string
      }
      annuaire_purger_lots: { Args: { p_limite?: number }; Returns: number }
      annuaire_rechercher: {
        Args: {
          p_decalage?: number
          p_intitule?: string
          p_lat?: number
          p_limite?: number
          p_lon?: number
          p_nouveaux_patients?: boolean
          p_rayon_km?: number
          p_specialites?: string[]
          p_specialites_equivalentes?: string[]
          p_texte?: string
        }
        Returns: {
          a_une_fiche: boolean
          code_postal: string
          code_profession: string
          competences: string[]
          distance_km: number
          lat: number
          lon: number
          mise_a_jour: string
          moyen_contact: string
          nom: string
          prenom: string
          rpps: string
          specialite: string
          specialite_code: string
          ville: string
        }[]
      }
      annuaire_source: { Args: never; Returns: string }
      search_articles: {
        Args: { max_results?: number; query: string }
        Returns: {
          extrait: string
          id: string
          image_couverture: string
          similarity_score: number
          slug: string
          titre: string
        }[]
      }
      search_categories: {
        Args: { max_results?: number; query: string }
        Returns: {
          icon: string
          id: string
          nom: string
          similarity_score: number
          slug: string
        }[]
      }
      search_editeurs: {
        Args: { max_results?: number; query: string }
        Returns: {
          id: string
          logo_url: string
          nom: string
          nom_commercial: string
          similarity_score: number
          slug: string
        }[]
      }
      search_solutions: {
        Args: { max_results?: number; query: string }
        Returns: {
          categorie_nom: string
          categorie_slug: string
          id: string
          logo_url: string
          nom: string
          similarity_score: number
          slug: string
        }[]
      }
      show_limit: { Args: never; Returns: number }
      show_trgm: { Args: { "": string }; Returns: string[] }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
