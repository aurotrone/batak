use crate::conversation::message::Message;
use crate::conversation::Conversation;
use crate::providers::base::ProviderUsage;
use crate::recipe::Recipe;
use crate::session::ExtensionState;
use anyhow::Result;
use oi_kit_agent::operation::{ConversationEffect, MachineEffect};

pub enum BatakEffect {
    Conversation(ConversationEffect),
    /// Replaces the conversation in place, keeping messages written concurrently.
    CompactConversation(Conversation),
    SetRecipe(Box<Option<Recipe>>),
    SetExtensionState {
        extension_name: &'static str,
        version: &'static str,
        value: serde_json::Value,
    },
    RecordUsage(Box<ProviderUsage>),
}

impl BatakEffect {
    pub fn extension_state<S: ExtensionState>(state: &S) -> Result<Self> {
        Ok(BatakEffect::SetExtensionState {
            extension_name: S::EXTENSION_NAME,
            version: S::VERSION,
            value: state.to_value()?,
        })
    }
}

impl MachineEffect for BatakEffect {
    fn ensure_message_ids(&mut self) {
        match self {
            BatakEffect::Conversation(effect) => effect.ensure_message_ids(),
            BatakEffect::CompactConversation(conversation) => {
                for message in conversation.messages_mut() {
                    if message.id.is_none() {
                        message.id = Some(format!("msg_{}", uuid::Uuid::new_v4()));
                    }
                }
            }
            _ => {}
        }
    }

    fn tool_results_mut(&mut self) -> Option<&mut Message> {
        match self {
            BatakEffect::Conversation(effect) => effect.tool_results_mut(),
            _ => None,
        }
    }
}

impl From<ConversationEffect> for BatakEffect {
    fn from(effect: ConversationEffect) -> Self {
        BatakEffect::Conversation(effect)
    }
}

impl From<Message> for BatakEffect {
    fn from(message: Message) -> Self {
        ConversationEffect::from(message).into()
    }
}

impl From<Conversation> for BatakEffect {
    fn from(conversation: Conversation) -> Self {
        ConversationEffect::from(conversation).into()
    }
}
