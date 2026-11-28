package com.placement.config;

import org.springframework.ai.chat.client.ChatClient;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class AiConfig {

    /**
     * Spring AI ChatClient backed by Google Gemini via its OpenAI-compatible endpoint.
     */
    @Bean
    public ChatClient geminiChatClient(ChatClient.Builder builder) {
        return builder.build();
    }
}
